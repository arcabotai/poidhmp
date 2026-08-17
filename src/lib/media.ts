import { POIDH_CHAINS } from '@/lib/chains';
import type { MarketplaceToken, NftStatus } from '@/lib/types';

export function hasUsableMediaUrl(url: string | null | undefined) {
  if (!url) return false;
  return /^(https?:\/\/|ipfs:\/\/|ar:\/|data:)/i.test(url.trim());
}

export function claimImageSrc(token: Pick<MarketplaceToken, 'cachedImageUrl' | 'url'>) {
  if (token.cachedImageUrl) return token.cachedImageUrl;
  if (hasUsableMediaUrl(token.url)) {
    return `/api/media?url=${encodeURIComponent(token.url ?? '')}`;
  }
  return null;
}

export function mediaRank(token: MarketplaceToken) {
  if (token.cachedImageUrl) return 0;
  if (hasUsableMediaUrl(token.url)) return 1;
  return 2;
}

export function resolveNftStatus(token: MarketplaceToken): NftStatus {
  if (token.nftStatus === 'v3-nft' || token.nftStatus === 'legacy-claim') {
    return token.nftStatus;
  }
  const chain = POIDH_CHAINS[token.chainKey];
  if (!chain) return 'unknown';
  return token.onChainId >= chain.v3ClaimIdMin ? 'v3-nft' : 'legacy-claim';
}

export function nftStatusLabel(status: NftStatus) {
  if (status === 'v3-nft') return 'v3 nft';
  if (status === 'legacy-claim') return 'legacy';
  return 'unverified';
}

export function claimStateLabel(token: MarketplaceToken) {
  if (token.isVoting) return 'voting';
  if (token.isAccepted) return 'accepted';
  return 'open';
}
