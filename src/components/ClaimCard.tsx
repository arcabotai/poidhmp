'use client';

import { useState } from 'react';
import { claimImageSrc, claimStateLabel, nftStatusLabel, resolveNftStatus } from '@/lib/media';
import { compactAddress } from '@/lib/uri';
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
      aria-label={`${token.title || `poidh claim #${token.tokenId}`} on ${token.chainName}`}
    >
      {showImage ? (
        <img
          className="tileMedia"
          src={src ?? undefined}
          alt={token.title || `poidh claim #${token.tokenId}`}
          loading="lazy"
          onError={() => setBroken(true)}
        />
      ) : (
        <div className="tileBlank">no proof pic</div>
      )}
      <div className="tileBody">
        <h3>{token.title || `claim #${token.tokenId}`}</h3>
        <div className="meta">
          {token.chainName} #{token.tokenId} · {nftStatusLabel(status)} · {state}
        </div>
        <div className="tileFoot">
          <span>issuer {compactAddress(token.issuer)}</span>
          <span>bounty #{token.bountyId}</span>
        </div>
      </div>
    </button>
  );
}
