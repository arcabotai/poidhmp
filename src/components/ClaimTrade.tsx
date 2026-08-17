'use client';

import { FormEvent, useState } from 'react';
import { parseEther } from 'viem';
import { useAccount, useReadContract, useSwitchChain, useWriteContract } from 'wagmi';
import { POIDH_CHAINS } from '@/lib/chains';
import { ERC721_ABI } from '@/lib/erc721';
import { formatNativePrice, MARKET_ABI, marketAddress, type MarketListing } from '@/lib/market';
import { resolveNftStatus } from '@/lib/media';
import type { MarketplaceToken } from '@/lib/types';
import { compactAddress } from '@/lib/uri';
import { tokenOwnedBy } from '@/lib/wallet';

type Props = {
  token: MarketplaceToken;
  listing?: MarketListing;
  liveOwner?: string;
  onChanged: () => void;
};

export function ClaimTrade({ token, listing, liveOwner, onChanged }: Props) {
  const chain = POIDH_CHAINS[token.chainKey];
  const market = marketAddress(token.chainKey);
  const status = resolveNftStatus(token);
  const { address, chainId } = useAccount();
  const { switchChainAsync, isPending: switching } = useSwitchChain();
  const { writeContractAsync, isPending: writing } = useWriteContract();
  const [price, setPrice] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const owner = liveOwner || token.nftOwner || token.owner;
  const mine = tokenOwnedBy({ ...token, owner }, address) || (listing && address && listing.seller.toLowerCase() === address.toLowerCase());
  const onRightChain = chainId === chain.chainId;
  const busy = switching || writing;

  const approved = useReadContract({
    address: chain.nftAddress,
    abi: ERC721_ABI,
    functionName: 'isApprovedForAll',
    args: address && market ? [address, market] : undefined,
    query: { enabled: Boolean(address && market && mine && !listing) },
  });

  async function ensureChain() {
    if (onRightChain) return;
    if (!switchChainAsync) throw new Error('switch to ' + chain.shortName + ' in your wallet');
    await switchChainAsync({ chainId: chain.chainId });
  }

  async function run(action: () => Promise<void>) {
    setError(null);
    setStatusNote(null);
    try {
      await ensureChain();
      await action();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'transaction failed');
    }
  }

  async function onList(event: FormEvent) {
    event.preventDefault();
    if (!market || !address) return;
    const value = parseEther(price);
    if (value === BigInt(0)) {
      setError('price must be greater than 0');
      return;
    }
    await run(async () => {
      if (!approved.data) {
        setStatusNote('approve the market to move this claim nft…');
        await writeContractAsync({
          address: chain.nftAddress,
          abi: ERC721_ABI,
          functionName: 'setApprovalForAll',
          args: [market, true],
          chainId: chain.chainId,
        });
      }
      setStatusNote('listing…');
      await writeContractAsync({
        address: market,
        abi: MARKET_ABI,
        functionName: 'list',
        args: [BigInt(token.tokenId), value],
        chainId: chain.chainId,
      });
      setStatusNote('listed');
      setPrice('');
    });
  }

  async function onBuy() {
    if (!market || !listing) return;
    await run(async () => {
      setStatusNote('buying…');
      await writeContractAsync({
        address: market,
        abi: MARKET_ABI,
        functionName: 'buy',
        args: [BigInt(token.tokenId)],
        value: BigInt(listing.price),
        chainId: chain.chainId,
      });
      setStatusNote('bought');
    });
  }

  async function onCancel() {
    if (!market || !listing) return;
    await run(async () => {
      setStatusNote('cancelling…');
      await writeContractAsync({
        address: market,
        abi: MARKET_ABI,
        functionName: 'cancel',
        args: [BigInt(token.tokenId)],
        chainId: chain.chainId,
      });
      setStatusNote('cancelled');
    });
  }

  if (status !== 'v3-nft') {
    return (
      <div className="tradeBox">
        <div className="detailKicker">native market</div>
        <p>legacy / indexed claims are not minted on the v3 nft contract, so they cannot be listed here.</p>
      </div>
    );
  }

  if (!market) {
    return (
      <div className="tradeBox">
        <div className="detailKicker">native market</div>
        <p>
          no poidh claim market is configured for {chain.shortName}. set `NEXT_PUBLIC_MARKET_{token.chainKey.toUpperCase()}`
          after deploying `PoidhClaimMarket`. this preview will not fake a listing.
        </p>
      </div>
    );
  }

  return (
    <div className="tradeBox">
      <div className="detailKicker">native market · {chain.currency}</div>
      {listing ? (
        <p>
          for sale at <b>{formatNativePrice(listing.price, token.chainKey)}</b> from {compactAddress(listing.seller)}
        </p>
      ) : (
        <p>not listed on the poidhmp market.</p>
      )}
      {!address ? <p>connect a wallet to list, buy, or cancel.</p> : null}
      {address && !onRightChain ? <p>wallet is on the wrong network. we will switch to {chain.shortName} before the tx.</p> : null}
      {error ? <p className="errorNote">{error}</p> : null}
      {statusNote ? <p>{statusNote}</p> : null}

      <div className="detailActions">
        {listing && address && listing.seller.toLowerCase() !== address.toLowerCase() ? (
          <button className="btn primary" type="button" disabled={busy} onClick={onBuy}>
            {busy ? 'working…' : `buy · ${formatNativePrice(listing.price, token.chainKey)}`}
          </button>
        ) : null}
        {listing && address && listing.seller.toLowerCase() === address.toLowerCase() ? (
          <button className="btn" type="button" disabled={busy} onClick={onCancel}>
            {busy ? 'working…' : 'cancel listing'}
          </button>
        ) : null}
      </div>

      {mine && !listing ? (
        <form className="tradeRow" onSubmit={onList}>
          <input
            inputMode="decimal"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            placeholder={`price in ${chain.currency}`}
            required
          />
          <button className="btn primary" type="submit" disabled={busy || !price}>
            {busy ? 'working…' : 'list'}
          </button>
        </form>
      ) : null}
    </div>
  );
}
