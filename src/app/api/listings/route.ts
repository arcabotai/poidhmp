import { NextResponse } from 'next/server';
import { createPublicClient, http } from 'viem';
import { CHAIN_ORDER, POIDH_CHAINS, type PoidhChainKey } from '@/lib/chains';
import { MARKET_ABI, marketAddress, type MarketListing } from '@/lib/market';

export const runtime = 'nodejs';
export const revalidate = 15;

async function fetchChainListings(chainKey: PoidhChainKey): Promise<{ listings: MarketListing[]; error?: string }> {
  const market = marketAddress(chainKey);
  if (!market) return { listings: [] };

  const chain = POIDH_CHAINS[chainKey];
  try {
    const client = createPublicClient({ transport: http(chain.rpcUrls[0]) });
    const tokenIds = await client.readContract({
      address: market,
      abi: MARKET_ABI,
      functionName: 'listedTokenIds',
    });

    const listings = await Promise.all(
      tokenIds.map(async (tokenId) => {
        const [seller, price] = await client.readContract({
          address: market,
          abi: MARKET_ABI,
          functionName: 'getListing',
          args: [tokenId],
        });
        if (seller === '0x0000000000000000000000000000000000000000' || price === BigInt(0)) return null;
        return {
          chainKey,
          chainId: chain.chainId,
          tokenId: tokenId.toString(),
          seller,
          price: price.toString(),
          marketAddress: market,
        } satisfies MarketListing;
      }),
    );

    return { listings: listings.filter((item): item is MarketListing => item !== null) };
  } catch (error) {
    return {
      listings: [],
      error: error instanceof Error ? error.message : 'listing read failed',
    };
  }
}

export async function GET() {
  const configured = CHAIN_ORDER.filter((key) => marketAddress(key));
  const settled = await Promise.all(configured.map((key) => fetchChainListings(key)));
  const listings = settled.flatMap((result) => result.listings);
  const errors = settled.flatMap((result, index) =>
    result.error ? [{ chain: configured[index], error: result.error }] : [],
  );

  return NextResponse.json({
    source: 'poidh-claim-market',
    fetchedAt: new Date().toISOString(),
    configured: configured.length > 0,
    configuredChains: configured,
    total: listings.length,
    errors,
    listings,
  });
}
