import { CHAIN_ORDER, POIDH_CHAINS, type PoidhChainKey } from '@/lib/chains';
import type { MarketplaceToken } from '@/lib/types';

export function walletConnectProjectId() {
  return process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID?.trim() ?? '';
}

export function hasWalletConnectProjectId() {
  return walletConnectProjectId().length > 0;
}

export function chainKeyFromId(chainId: number | undefined): PoidhChainKey | undefined {
  if (!chainId) return undefined;
  return CHAIN_ORDER.find((key) => POIDH_CHAINS[key].chainId === chainId);
}

export function tokenOwnedBy(token: MarketplaceToken, address: string | undefined) {
  if (!address) return false;
  const needle = address.toLowerCase();
  return [token.owner, token.nftOwner, token.mintedOwner]
    .some((value) => value?.toLowerCase() === needle);
}
