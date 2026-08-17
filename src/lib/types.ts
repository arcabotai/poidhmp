import type { PoidhChainKey } from '@/lib/chains';

export type NftStatus = 'v3-nft' | 'legacy-claim' | 'unknown';
export type ProtocolVersion = 'v3' | 'legacy' | 'unknown';
export type MarketChain = 'all' | PoidhChainKey;
export type NftFilter = 'all' | 'v3' | 'legacy';
export type StatusFilter = 'all' | 'accepted' | 'escrow' | 'voting';
export type SortMode = 'newest' | 'tokenDesc' | 'acceptedFirst';

export type MarketplaceToken = {
  id: number;
  chainId: number;
  chainKey: PoidhChainKey;
  chainName: string;
  onChainId: number;
  tokenId: string;
  title: string;
  description: string;
  url: string | null;
  issuer: string;
  isAccepted: boolean;
  isVoting: boolean;
  bountyId: number;
  owner: string;
  cachedImageUrl?: string;
  nftStatus: NftStatus;
  protocolVersion: ProtocolVersion;
  nftOwner?: string;
  mintStatus?: 'minted' | 'indexed-only' | 'unknown';
  mintedOwner?: string;
  explorerUrl: string;
  openseaUrl?: string;
};

export type TokensResponse = {
  source: string;
  fetchedAt: string;
  total: number;
  totalUnfiltered: number;
  countsByChain: Record<string, number>;
  imageCache?: { enabled: boolean; generatedAt?: string; totalCached?: number; totalFailed?: number };
  errors: { chain: string; error: string }[];
  mintStatusCache?: {
    enabled: boolean;
    generatedAt?: string;
    totalChecked?: number;
    totalMinted?: number;
    totalIndexedOnly?: number;
    totalUnknown?: number;
  };
  nftStatusCache?: {
    enabled: boolean;
    generatedAt?: string;
    totalChecked?: number;
    totalV3Nft?: number;
    totalLegacyClaim?: number;
    totalUnknown?: number;
  };
  stats?: { byNftStatus?: Record<string, number>; byProtocolVersion?: Record<string, number> };
  tokens: MarketplaceToken[];
};

export type LookupResult = {
  chain: {
    key: string;
    name: string;
    chainId: number;
    currency: string;
    nftAddress: string;
    bountyAddress: string;
  };
  tokenId: string;
  owner: string;
  collectionName?: string;
  collectionSymbol?: string;
  tokenUri?: string;
  resolvedTokenUri?: string;
  metadata?: {
    name?: string;
    description?: string;
    image?: string;
    animation_url?: string;
    external_url?: string;
    attributes?: unknown;
  };
  metadataError?: string;
  media?: { image?: string; animationUrl?: string };
  links: { explorerCollection: string; explorerToken: string; opensea?: string };
};
