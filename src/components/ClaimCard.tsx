'use client';

import { useState } from 'react';
import { claimImageSrc, claimStateLabel, nftStatusLabel, resolveNftStatus } from '@/lib/media';
import type { MarketplaceToken } from '@/lib/types';

type Props = {
  token: MarketplaceToken;
  featured?: boolean;
  onOpen: (token: MarketplaceToken) => void;
};

export function ClaimCard({ token, featured, onOpen }: Props) {
  const src = claimImageSrc(token);
  const status = resolveNftStatus(token);
  const state = claimStateLabel(token);
  const [broken, setBroken] = useState(false);
  const showImage = Boolean(src) && !broken;

  return (
    <button
      type="button"
      className={`tile ${featured ? 'hero' : 'std'}`}
      onClick={() => onOpen(token)}
      aria-label={`${token.title || `POIDH claim #${token.tokenId}`} on ${token.chainName}`}
    >
      <div className="tileTop">
        <span className="pill">{token.chainName} #{token.tokenId}</span>
        <span className={`pill ${status === 'v3-nft' ? 'v3' : 'legacy'}`}>{nftStatusLabel(status)}</span>
      </div>
      {showImage ? (
        <img
          className="tileMedia"
          src={src ?? undefined}
          alt={token.title || `POIDH claim #${token.tokenId}`}
          loading="lazy"
          onError={() => setBroken(true)}
        />
      ) : (
        <div className="tileBlank">no proof pic</div>
      )}
      <div className="tileShade">
        <h3>{token.title || `claim #${token.tokenId}`}</h3>
        <div className="meta">
          {state} · bounty #{token.bountyId}
        </div>
      </div>
    </button>
  );
}
