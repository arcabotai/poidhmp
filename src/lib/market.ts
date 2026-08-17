import { CHAIN_ORDER, POIDH_CHAINS, type PoidhChainKey } from '@/lib/chains';

export type MarketListing = {
  chainKey: PoidhChainKey;
  chainId: number;
  tokenId: string;
  seller: `0x${string}`;
  price: string;
  marketAddress: `0x${string}`;
};

export const MARKET_ABI = [
  {
    type: 'function',
    name: 'list',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'tokenId', type: 'uint256' },
      { name: 'price', type: 'uint256' },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'buy',
    stateMutability: 'payable',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'cancel',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'getListing',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [
      { name: 'seller', type: 'address' },
      { name: 'price', type: 'uint256' },
    ],
  },
  {
    type: 'function',
    name: 'listedTokenIds',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256[]' }],
  },
  {
    type: 'function',
    name: 'listedCount',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'nft',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'address' }],
  },
] as const;

const ENV_KEYS: Record<PoidhChainKey, string> = {
  ethereum: 'NEXT_PUBLIC_MARKET_ETHEREUM',
  arbitrum: 'NEXT_PUBLIC_MARKET_ARBITRUM',
  base: 'NEXT_PUBLIC_MARKET_BASE',
  degen: 'NEXT_PUBLIC_MARKET_DEGEN',
};

export function marketAddress(key: PoidhChainKey): `0x${string}` | undefined {
  const raw = process.env[ENV_KEYS[key]]?.trim();
  if (!raw || !/^0x[a-fA-F0-9]{40}$/.test(raw)) return undefined;
  return raw as `0x${string}`;
}

export function configuredMarketChains() {
  return CHAIN_ORDER.filter((key) => marketAddress(key));
}

export function listingKey(chainKey: PoidhChainKey, tokenId: string) {
  return `${chainKey}:${tokenId}`;
}

export function formatNativePrice(priceWei: string, chainKey: PoidhChainKey) {
  const whole = BigInt(priceWei);
  const base = BigInt(10) ** BigInt(18);
  const integer = whole / base;
  const frac = (whole % base).toString().padStart(18, '0').replace(/0+$/, '').slice(0, 6);
  const amount = frac ? `${integer.toString()}.${frac}` : integer.toString();
  return `${amount} ${POIDH_CHAINS[chainKey].currency}`;
}
