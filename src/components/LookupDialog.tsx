'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { CHAIN_ORDER, explorerTokenUrl, openseaAssetUrl, POIDH_CHAINS, type PoidhChainKey } from '@/lib/chains';
import type { LookupResult } from '@/lib/types';
import { compactAddress } from '@/lib/uri';

const featuredIds: Record<PoidhChainKey, string[]> = {
  base: ['987', '1000', '1200'],
  arbitrum: ['181', '200', '250'],
  ethereum: ['1', '2', '10'],
  degen: ['1198', '1250', '1500'],
};

type Props = {
  initialChain: PoidhChainKey;
  initialTokenId: string;
  onClose: () => void;
};

export function LookupDialog({ initialChain, initialTokenId, onClose }: Props) {
  const [chainKey, setChainKey] = useState<PoidhChainKey>(initialChain);
  const [tokenId, setTokenId] = useState(initialTokenId);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const chain = POIDH_CHAINS[chainKey];
  const quickIds = useMemo(() => featuredIds[chainKey], [chainKey]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function lookup(event?: FormEvent) {
    event?.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const response = await fetch(`/api/nft?chain=${chainKey}&tokenId=${encodeURIComponent(tokenId)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Lookup failed');
      setResult(data as LookupResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lookup failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="overlay" onClick={onClose} role="presentation">
      <div className="lookup" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Look up a claim NFT">
        <h2>Look up a claim NFT</h2>
        <p>Reads ownerOf and tokenURI on the canonical v3 contract. Legacy indexed claims will not resolve here.</p>
        <form onSubmit={lookup}>
          <div className="lookupRow">
            <div className="field">
              <label>Chain</label>
              <select
                value={chainKey}
                onChange={(event) => {
                  const next = event.target.value as PoidhChainKey;
                  setChainKey(next);
                  setTokenId(featuredIds[next][0]);
                  setResult(null);
                  setError(null);
                }}
              >
                {CHAIN_ORDER.map((key) => (
                  <option key={key} value={key}>{POIDH_CHAINS[key].name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Token ID</label>
              <input
                inputMode="numeric"
                pattern="[0-9]*"
                value={tokenId}
                onChange={(event) => setTokenId(event.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 987"
              />
            </div>
          </div>
          <div className="quickIds">
            {quickIds.map((id) => (
              <button className="chip" key={id} type="button" onClick={() => setTokenId(id)}>#{id}</button>
            ))}
          </div>
          {error ? <p className="errorNote">{error}</p> : null}
          <button className="btn primary" type="submit" disabled={loading || !tokenId}>
            {loading ? 'Reading contract…' : 'Look up'}
          </button>
        </form>

        {result ? (
          <div style={{ marginTop: 18 }}>
            <div className="detailMedia" style={{ height: 280, borderRadius: 16, overflow: 'hidden', marginBottom: 14 }}>
              {result.media?.image ? (
                <img src={result.media.image} alt={result.metadata?.name || `POIDH #${result.tokenId}`} />
              ) : (
                <div className="tileBlank">no image in tokenURI</div>
              )}
            </div>
            <div className="detailKicker">{result.collectionSymbol || 'POIDH'} · #{result.tokenId}</div>
            <h2 style={{ fontSize: 28 }}>{result.metadata?.name || result.collectionName || `POIDH claim #${result.tokenId}`}</h2>
            <p>{result.metadata?.description || result.metadataError || 'Metadata loaded without a description.'}</p>
            <div className="kv"><span>Owner</span><span>{compactAddress(result.owner)}</span></div>
            <div className="kv"><span>NFT</span><span>{compactAddress(result.chain.nftAddress)}</span></div>
            <div className="detailActions">
              <a className="btn primary" href={result.links.explorerToken} target="_blank" rel="noreferrer">Explorer token</a>
              {result.links.opensea ? <a className="btn" href={result.links.opensea} target="_blank" rel="noreferrer">OpenSea</a> : null}
              {result.metadata?.external_url ? <a className="btn" href={result.metadata.external_url} target="_blank" rel="noreferrer">External</a> : null}
            </div>
          </div>
        ) : (
          <div className="detailActions" style={{ marginTop: 14 }}>
            <a className="btn" href={explorerTokenUrl(chain, tokenId || undefined)} target="_blank" rel="noreferrer">Token explorer</a>
            {openseaAssetUrl(chain, tokenId || '0') ? (
              <a className="btn" href={openseaAssetUrl(chain, tokenId || '0')} target="_blank" rel="noreferrer">OpenSea</a>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
