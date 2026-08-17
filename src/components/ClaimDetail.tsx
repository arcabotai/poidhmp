'use client';

import { useEffect, useState } from 'react';
import {
  explorerAddressUrl,
  explorerTokenUrl,
  openseaAssetUrl,
  poidhBountyUrl,
  POIDH_CHAINS,
} from '@/lib/chains';
import { claimImageSrc, claimStateLabel, nftStatusLabel, resolveNftStatus } from '@/lib/media';
import type { LookupResult, MarketplaceToken } from '@/lib/types';
import { compactAddress } from '@/lib/uri';

type Props = {
  token: MarketplaceToken;
  onClose: () => void;
  onLookup: (chainKey: MarketplaceToken['chainKey'], tokenId: string) => void;
};

export function ClaimDetail({ token, onClose, onLookup }: Props) {
  const chain = POIDH_CHAINS[token.chainKey];
  const status = resolveNftStatus(token);
  const [live, setLive] = useState<LookupResult | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveLoading, setLiveLoading] = useState(status === 'v3-nft');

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
          <p className="lede">{description || 'No description on this claim.'}</p>
          <div className="badgeRow">
            <span className={`pill ${status === 'v3-nft' ? 'v3' : 'legacy'}`}>{nftStatusLabel(status)}</span>
            <span className={`pill ${token.isVoting ? 'voting' : ''}`}>{claimStateLabel(token)}</span>
            {token.cachedImageUrl ? <span className="pill">cached media</span> : null}
          </div>
          <div className="kv"><span>Owner</span><a href={`${chain.explorerBase}/address/${owner}`} target="_blank" rel="noreferrer">{compactAddress(owner)}</a></div>
          <div className="kv"><span>Issuer</span><a href={`${chain.explorerBase}/address/${token.issuer}`} target="_blank" rel="noreferrer">{compactAddress(token.issuer)}</a></div>
          <div className="kv"><span>Bounty</span><a href={bountyUrl} target="_blank" rel="noreferrer">#{token.bountyId} on poidh.xyz</a></div>
          <div className="kv"><span>Contract</span><a href={explorerAddressUrl(chain)} target="_blank" rel="noreferrer">{compactAddress(chain.nftAddress)}</a></div>
          <div className="kv">
            <span>On-chain</span>
            <span>
              {liveLoading ? 'reading ownerOf + tokenURI…' : live ? `minted · ${live.collectionSymbol || 'POIDH'}` : liveError || 'indexed claim only'}
            </span>
          </div>
          {live?.resolvedTokenUri ? (
            <div className="kv"><span>tokenURI</span><a href={live.resolvedTokenUri} target="_blank" rel="noreferrer">open metadata</a></div>
          ) : null}
          <div className="detailActions">
            <a className="btn primary" href={tokenExplorer} target="_blank" rel="noreferrer">{status === 'v3-nft' ? 'Explorer token' : 'Explorer contract'}</a>
            {status === 'v3-nft' && market ? <a className="btn" href={market} target="_blank" rel="noreferrer">OpenSea</a> : null}
            <a className="btn" href={bountyUrl} target="_blank" rel="noreferrer">Bounty</a>
            <button className="btn" type="button" onClick={() => onLookup(token.chainKey, token.tokenId)}>Look up NFT</button>
          </div>
        </div>
      </article>
    </div>
  );
}
