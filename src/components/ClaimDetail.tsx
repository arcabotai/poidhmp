'use client';

import { useEffect, useState } from 'react';
import { useAccount } from 'wagmi';
import {
  explorerAddressUrl,
  explorerTokenUrl,
  openseaAssetUrl,
  poidhBountyUrl,
  POIDH_CHAINS,
} from '@/lib/chains';
import { ClaimTrade } from '@/components/ClaimTrade';
import { formatNativePrice, type MarketListing } from '@/lib/market';
import { claimImageSrc, claimStateLabel, nftStatusLabel, resolveNftStatus } from '@/lib/media';
import type { LookupResult, MarketplaceToken } from '@/lib/types';
import { compactAddress } from '@/lib/uri';
import { tokenOwnedBy } from '@/lib/wallet';

type Props = {
  token: MarketplaceToken;
  listing?: MarketListing;
  onClose: () => void;
  onLookup: (chainKey: MarketplaceToken['chainKey'], tokenId: string) => void;
  onListingsChange: () => void;
};

export function ClaimDetail({ token, listing, onClose, onLookup, onListingsChange }: Props) {
  const chain = POIDH_CHAINS[token.chainKey];
  const status = resolveNftStatus(token);
  const [live, setLive] = useState<LookupResult | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveLoading, setLiveLoading] = useState(status === 'v3-nft');
  const { address } = useAccount();
  const mine = tokenOwnedBy(token, address)
    || (live?.owner && address ? live.owner.toLowerCase() === address.toLowerCase() : false)
    || (listing && address ? listing.seller.toLowerCase() === address.toLowerCase() : false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    setLive(null);
    setLiveError(null);
    if (status !== 'v3-nft') {
      setLiveLoading(false);
      return;
    }
    setLiveLoading(true);
    fetch(`/api/nft?chain=${token.chainKey}&tokenId=${encodeURIComponent(token.tokenId)}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Live lookup failed');
        if (!cancelled) setLive(data as LookupResult);
      })
      .catch((error) => {
        if (!cancelled) setLiveError(error instanceof Error ? error.message : 'Live lookup failed');
      })
      .finally(() => {
        if (!cancelled) setLiveLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status, token.chainKey, token.tokenId]);

  const image = live?.media?.image || claimImageSrc(token);
  const title = live?.metadata?.name || token.title || `POIDH claim #${token.tokenId}`;
  const description = live?.metadata?.description || token.description;
  const owner = live?.owner || token.nftOwner || token.owner;
  const tokenExplorer = status === 'v3-nft' ? explorerTokenUrl(chain, token.tokenId) : explorerAddressUrl(chain);
  const market = openseaAssetUrl(chain, token.tokenId);
  const bountyUrl = poidhBountyUrl(chain, token.bountyId);

  return (
    <div className="overlay" onClick={onClose} role="presentation">
      <article className="detail" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <div className="detailMedia">
          <button className="closeX" type="button" onClick={onClose} aria-label="Close">×</button>
          {live?.media?.animationUrl ? (
            <video src={live.media.animationUrl} poster={image ?? undefined} controls autoPlay muted loop />
          ) : image ? (
            <img src={image} alt={title} />
          ) : (
            <div className="tileBlank">no proof pic in metadata</div>
          )}
        </div>
        <div className="detailBody">
          <div className="detailKicker">{token.chainName} · claim #{token.tokenId}</div>
          <h2>{title}</h2>
          <p className="lede">{description || 'no description on this claim.'}</p>
          <div className="badgeRow">
            <span className="badge">{nftStatusLabel(status)}</span>
            <span className="badge">{claimStateLabel(token)}</span>
            {mine ? <span className="badge">yours</span> : null}
            {listing ? <span className="badge">for sale · {formatNativePrice(listing.price, token.chainKey)}</span> : null}
            {token.cachedImageUrl ? <span className="badge">cached media</span> : null}
          </div>
          <div className="kv"><span>owner</span><a href={`${chain.explorerBase}/address/${owner}`} target="_blank" rel="noreferrer">{compactAddress(owner)}</a></div>
          <div className="kv"><span>issuer</span><a href={`${chain.explorerBase}/address/${token.issuer}`} target="_blank" rel="noreferrer">{compactAddress(token.issuer)}</a></div>
          <div className="kv"><span>bounty</span><a href={bountyUrl} target="_blank" rel="noreferrer">#{token.bountyId} on poidh.xyz</a></div>
          <div className="kv"><span>contract</span><a href={explorerAddressUrl(chain)} target="_blank" rel="noreferrer">{compactAddress(chain.nftAddress)}</a></div>
          <div className="kv">
            <span>on-chain</span>
            <span>
              {liveLoading ? 'reading ownerOf + tokenURI…' : live ? `minted · ${live.collectionSymbol || 'poidh'}` : liveError || 'indexed claim only'}
            </span>
          </div>
          {live?.resolvedTokenUri ? (
            <div className="kv"><span>tokenuri</span><a href={live.resolvedTokenUri} target="_blank" rel="noreferrer">open metadata</a></div>
          ) : null}
          {listing ? (
            <div className="kv"><span>price</span><span>{formatNativePrice(listing.price, token.chainKey)}</span></div>
          ) : null}
          <ClaimTrade token={token} listing={listing} liveOwner={live?.owner} onChanged={onListingsChange} />
          <div className="detailActions">
            <a className="btn primary" href={tokenExplorer} target="_blank" rel="noreferrer">{status === 'v3-nft' ? 'explorer token' : 'explorer contract'}</a>
            {status === 'v3-nft' && market ? <a className="btn" href={market} target="_blank" rel="noreferrer">opensea</a> : null}
            <a className="btn" href={bountyUrl} target="_blank" rel="noreferrer">bounty</a>
            <button className="btn" type="button" onClick={() => onLookup(token.chainKey, token.tokenId)}>look up nft</button>
          </div>
        </div>
      </article>
    </div>
  );
}
