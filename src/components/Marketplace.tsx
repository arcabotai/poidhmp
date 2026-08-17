'use client';

import { useEffect, useMemo, useState } from 'react';
import { ClaimCard } from '@/components/ClaimCard';
import { ClaimDetail } from '@/components/ClaimDetail';
import { LookupDialog } from '@/components/LookupDialog';
import { CHAIN_ORDER, POIDH_CHAINS, type PoidhChainKey } from '@/lib/chains';
import { hasUsableMediaUrl, mediaRank, resolveNftStatus } from '@/lib/media';
import type { MarketChain, MarketplaceToken, NftFilter, SortMode, StatusFilter, TokensResponse } from '@/lib/types';

const PAGE_SIZE = 48;

function readSearchParams() {
  if (typeof window === 'undefined') {
    return { chain: 'all' as MarketChain, id: '', lookup: false };
  }
  const params = new URLSearchParams(window.location.search);
  const chainParam = params.get('chain');
  const chain: MarketChain = chainParam && (chainParam === 'all' || chainParam in POIDH_CHAINS)
    ? chainParam as MarketChain
    : 'all';
  return {
    chain,
    id: params.get('id') ?? '',
    lookup: params.get('lookup') === '1',
  };
}

function writeSearchParams(next: { chain: MarketChain; id?: string; lookup?: boolean }) {
  const params = new URLSearchParams();
  if (next.chain !== 'all') params.set('chain', next.chain);
  if (next.id) params.set('id', next.id);
  if (next.lookup) params.set('lookup', '1');
  const query = params.toString();
  const url = query ? `/?${query}` : '/';
  window.history.replaceState(null, '', url);
}

export function Marketplace() {
  const [tokensData, setTokensData] = useState<TokensResponse | null>(null);
  const [tokensError, setTokensError] = useState<string | null>(null);
  const [tokensLoading, setTokensLoading] = useState(true);
  const [marketChain, setMarketChain] = useState<MarketChain>('all');
  const [nftFilter, setNftFilter] = useState<NftFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [query, setQuery] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [issuerFilter, setIssuerFilter] = useState('');
  const [bountyFilter, setBountyFilter] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<MarketplaceToken | null>(null);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [lookupChain, setLookupChain] = useState<PoidhChainKey>('base');
  const [lookupTokenId, setLookupTokenId] = useState('987');
  const [urlClaimId, setUrlClaimId] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadTokens() {
      setTokensLoading(true);
      setTokensError(null);
      try {
        const response = await fetch('/api/tokens');
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to fetch marketplace tokens');
        if (!cancelled) setTokensData(data as TokensResponse);
      } catch (err) {
        if (!cancelled) setTokensError(err instanceof Error ? err.message : 'Failed to fetch marketplace tokens');
      } finally {
        if (!cancelled) setTokensLoading(false);
      }
    }
    loadTokens();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const initial = readSearchParams();
    setMarketChain(initial.chain);
    if (initial.chain !== 'all') setLookupChain(initial.chain);
    if (initial.id) {
      setLookupTokenId(initial.id);
      setUrlClaimId(initial.id);
    }
    if (initial.lookup) setLookupOpen(true);
  }, []);

  useEffect(() => {
    if (!tokensData || !urlClaimId) return;
    const match = tokensData.tokens.find((token) => {
      if (token.tokenId !== urlClaimId) return false;
      if (marketChain !== 'all') return token.chainKey === marketChain;
      return true;
    });
    if (match) setSelected(match);
  }, [marketChain, tokensData, urlClaimId]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === '/' && !lookupOpen && !selected) {
        const target = event.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
        event.preventDefault();
        setLookupOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lookupOpen, selected]);

  const counts = useMemo(() => {
    const tokens = tokensData?.tokens ?? [];
    const byChain = CHAIN_ORDER.reduce<Record<string, number>>((acc, key) => {
      acc[key] = tokensData?.countsByChain?.[key] ?? tokens.filter((token) => token.chainKey === key).length;
      return acc;
    }, {});
    return {
      all: tokensData?.total ?? tokens.length,
      byChain,
      v3: tokens.filter((token) => resolveNftStatus(token) === 'v3-nft').length,
      legacy: tokens.filter((token) => resolveNftStatus(token) === 'legacy-claim').length,
      accepted: tokens.filter((token) => token.isAccepted).length,
    };
  }, [tokensData]);

  const filteredTokens = useMemo(() => {
    const q = query.trim().toLowerCase();
    const owner = ownerFilter.trim().toLowerCase();
    const issuer = issuerFilter.trim().toLowerCase();
    const bounty = bountyFilter.trim();

    const filtered = (tokensData?.tokens ?? []).filter((token) => {
      const status = resolveNftStatus(token);
      if (marketChain !== 'all' && token.chainKey !== marketChain) return false;
      if (nftFilter === 'v3' && status !== 'v3-nft') return false;
      if (nftFilter === 'legacy' && status !== 'legacy-claim') return false;
      if (statusFilter === 'accepted' && !token.isAccepted) return false;
      if (statusFilter === 'escrow' && token.isAccepted) return false;
      if (statusFilter === 'voting' && !token.isVoting) return false;
      if (owner && !token.owner?.toLowerCase().includes(owner)) return false;
      if (issuer && !token.issuer?.toLowerCase().includes(issuer)) return false;
      if (bounty && String(token.bountyId) !== bounty) return false;
      if (!q) return true;
      return [token.title, token.description, token.tokenId, token.owner, token.issuer, token.chainName, token.bountyId]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });

    return filtered.sort((a, b) => {
      if (sortMode === 'tokenDesc') return b.onChainId - a.onChainId;
      if (sortMode === 'acceptedFirst') return Number(b.isAccepted) - Number(a.isAccepted) || b.onChainId - a.onChainId;
      return mediaRank(a) - mediaRank(b) || b.onChainId - a.onChainId;
    });
  }, [bountyFilter, issuerFilter, marketChain, nftFilter, ownerFilter, query, sortMode, statusFilter, tokensData]);

  const featured = useMemo(
    () => filteredTokens.filter((token) => token.cachedImageUrl || hasUsableMediaUrl(token.url)).slice(0, 3),
    [filteredTokens],
  );
  const featuredKeys = useMemo(() => new Set(featured.map((token) => `${token.chainKey}:${token.tokenId}`)), [featured]);
  const galleryTokens = useMemo(
    () => filteredTokens.filter((token) => !featuredKeys.has(`${token.chainKey}:${token.tokenId}`)),
    [featuredKeys, filteredTokens],
  );

  function resetVisible() {
    setVisibleCount(PAGE_SIZE);
  }

  function setChain(next: MarketChain) {
    setMarketChain(next);
    resetVisible();
    if (next !== 'all') setLookupChain(next);
    writeSearchParams({ chain: next, id: selected?.tokenId, lookup: lookupOpen });
  }

  function openToken(token: MarketplaceToken) {
    setSelected(token);
    setLookupChain(token.chainKey);
    setLookupTokenId(token.tokenId);
    writeSearchParams({ chain: marketChain, id: token.tokenId });
  }

  function closeDetail() {
    setSelected(null);
    writeSearchParams({ chain: marketChain });
  }

  function openLookup(chainKey?: PoidhChainKey, tokenId?: string) {
    if (chainKey) setLookupChain(chainKey);
    if (tokenId) setLookupTokenId(tokenId);
    setLookupOpen(true);
    writeSearchParams({ chain: marketChain, id: tokenId || selected?.tokenId, lookup: true });
  }

  function closeLookup() {
    setLookupOpen(false);
    writeSearchParams({ chain: marketChain, id: selected?.tokenId });
  }

  const loaded = Boolean(tokensData);
  const failedHard = Boolean(tokensError) && !tokensData;
  const countLabel = (value: number) => (tokensLoading && !loaded ? '…' : value.toLocaleString());

  return (
    <div className="shell">
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brandName">poidhmp</span>
          <span className="brandMeta">claim nfts</span>
        </a>
        <nav className="chainSwitch" aria-label="Chains">
          <button className={`chainTab ${marketChain === 'all' ? 'active' : ''}`} type="button" onClick={() => setChain('all')}>
            <b>All</b>
            <span>{countLabel(counts.all)} claims</span>
          </button>
          {CHAIN_ORDER.map((key) => (
            <button
              key={key}
              className={`chainTab ${marketChain === key ? 'active' : ''}`}
              type="button"
              onClick={() => setChain(key)}
            >
              <b>{POIDH_CHAINS[key].shortName}</b>
              <span>{countLabel(counts.byChain[key] ?? 0)}</span>
            </button>
          ))}
        </nav>
        <div className="topActions">
          <a className="ghostLink" href="https://poidh.xyz" target="_blank" rel="noreferrer">poidh.xyz</a>
          <button className="btn primary" type="button" onClick={() => openLookup()}>Look up</button>
        </div>
      </header>

      <main className="stage">
        <section className="masthead">
          <div>
            <h1>Proof, on-chain.</h1>
            <p>
              Discovery for canonical POIDH v3 claim NFTs across Ethereum, Arbitrum, Base, and Degen.
              Browse official indexer inventory. No listings, no escrow, no money moved here.
            </p>
          </div>
          {loaded ? (
            <div className="mastStats">
              <div><b>{counts.v3.toLocaleString()}</b>v3 nfts</div>
              <div><b>{counts.legacy.toLocaleString()}</b>legacy</div>
              <div><b>{counts.accepted.toLocaleString()}</b>accepted</div>
            </div>
          ) : null}
        </section>

        {tokensData?.errors?.length ? (
          <div className="warn">
            Partial indexer errors: {tokensData.errors.map((item) => `${item.chain}: ${item.error}`).join('; ')}
          </div>
        ) : null}

        {failedHard ? (
          <div className="fail">
            <h2>Inventory did not load.</h2>
            <p>{tokensError}. This page reads `indexer.poidh.xyz/claim/:chainId` and the existing Railway cache. Nothing is listed or sold here.</p>
            <button className="btn primary" type="button" onClick={() => window.location.reload()}>Retry</button>
          </div>
        ) : null}

        {tokensLoading && !loaded ? (
          <>
            <div className="featured">
              <div className="tile hero skeleton" />
              <div className="tile hero skeleton" />
              <div className="tile hero skeleton" />
            </div>
            <div className="gallery">
              {Array.from({ length: 8 }, (_, index) => <div className="tile std skeleton" key={index} />)}
            </div>
          </>
        ) : null}

        {loaded ? (
          <>
            <div className="toolbar">
              <button className={`chip ${nftFilter === 'all' && statusFilter === 'all' ? 'active' : ''}`} type="button" onClick={() => { setNftFilter('all'); setStatusFilter('all'); resetVisible(); }}>All</button>
              <button className={`chip ${nftFilter === 'v3' ? 'active' : ''}`} type="button" onClick={() => { setNftFilter('v3'); resetVisible(); }}>V3 NFTs</button>
              <button className={`chip ${nftFilter === 'legacy' ? 'active' : ''}`} type="button" onClick={() => { setNftFilter('legacy'); resetVisible(); }}>Legacy</button>
              <button className={`chip ${statusFilter === 'accepted' ? 'active' : ''}`} type="button" onClick={() => { setStatusFilter(statusFilter === 'accepted' ? 'all' : 'accepted'); resetVisible(); }}>Accepted</button>
              <button className={`chip ${statusFilter === 'voting' ? 'active' : ''}`} type="button" onClick={() => { setStatusFilter(statusFilter === 'voting' ? 'all' : 'voting'); resetVisible(); }}>Voting</button>
              <input className="search" value={query} onChange={(event) => { setQuery(event.target.value); resetVisible(); }} placeholder="Search title, owner, bounty, token…" />
              <select className="sort" value={sortMode} onChange={(event) => { setSortMode(event.target.value as SortMode); resetVisible(); }}>
                <option value="newest">Best media + newest</option>
                <option value="tokenDesc">Token ID high → low</option>
                <option value="acceptedFirst">Accepted first</option>
              </select>
              <button className="chip" type="button" onClick={() => setShowMore((value) => !value)}>{showMore ? 'Hide filters' : 'More'}</button>
              {showMore ? (
                <div className="moreWrap">
                  <div className="moreGrid">
                    <div className="field">
                      <label>Owner</label>
                      <input value={ownerFilter} onChange={(event) => { setOwnerFilter(event.target.value); resetVisible(); }} placeholder="0x…" />
                    </div>
                    <div className="field">
                      <label>Issuer</label>
                      <input value={issuerFilter} onChange={(event) => { setIssuerFilter(event.target.value); resetVisible(); }} placeholder="0x…" />
                    </div>
                    <div className="field">
                      <label>Bounty ID</label>
                      <input inputMode="numeric" value={bountyFilter} onChange={(event) => { setBountyFilter(event.target.value.replace(/\D/g, '')); resetVisible(); }} placeholder="on-chain id" />
                    </div>
                    <div className="field">
                      <label>Claim state</label>
                      <select className="sort" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as StatusFilter); resetVisible(); }}>
                        <option value="all">All states</option>
                        <option value="accepted">Accepted</option>
                        <option value="escrow">Open / unaccepted</option>
                        <option value="voting">Voting</option>
                      </select>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {filteredTokens.length === 0 ? (
              <div className="empty">
                <h2>No claims match.</h2>
                <p>Inventory loaded {counts.all.toLocaleString()} official POIDH claims. Change chain, clear search, or look up a token ID on the v3 contract.</p>
                <button className="btn" type="button" onClick={() => { setQuery(''); setNftFilter('all'); setStatusFilter('all'); setOwnerFilter(''); setIssuerFilter(''); setBountyFilter(''); resetVisible(); }}>Clear filters</button>
              </div>
            ) : (
              <>
                {featured.length > 0 ? (
                  <div className="featured">
                    {featured.map((token) => (
                      <ClaimCard key={`feat-${token.chainKey}-${token.tokenId}`} token={token} featured onOpen={openToken} />
                    ))}
                  </div>
                ) : null}
                <div className="gallery">
                  {galleryTokens.slice(0, visibleCount).map((token) => (
                    <ClaimCard key={`${token.chainKey}-${token.tokenId}`} token={token} onOpen={openToken} />
                  ))}
                </div>
                {galleryTokens.length > visibleCount ? (
                  <div className="loadMore">
                    <button className="btn primary" type="button" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
                      Load more claims
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </>
        ) : null}
      </main>

      <footer className="foot">
        Discovery only · official indexer <a href="https://indexer.poidh.xyz/swagger" target="_blank" rel="noreferrer">indexer.poidh.xyz</a>
        {' · '}
        <a href="https://poidh.xyz" target="_blank" rel="noreferrer">poidh.xyz</a>
        {' · '}
        press / to look up a token
      </footer>

      {selected ? (
        <ClaimDetail
          token={selected}
          onClose={closeDetail}
          onLookup={(chainKey, tokenId) => openLookup(chainKey, tokenId)}
        />
      ) : null}
      {lookupOpen ? (
        <LookupDialog initialChain={lookupChain} initialTokenId={lookupTokenId} onClose={closeLookup} />
      ) : null}
    </div>
  );
}
