# POIDHMP

Standalone marketplace for canonical POIDH v3 claim NFTs, hosted at `poidhmp.arcabot.ai`.

Official [poidh](https://github.com/picsoritdidnthappen/poidh-v3) is a bounty protocol. `createClaim` mints a normal transferable ERC-721; accepting a bounty pays the claimant. There is **no** list/buy/sell in poidh-app or poidh-v3. This repo adds that secondary market.

## What it does

- Browses official POIDH claim inventory from `https://indexer.poidh.xyz/claim/:chainId`, plus the existing Railway cache when configured.
- Distinguishes minted v3 claim NFTs from legacy / indexed claims.
- Looks up a claim NFT by chain + token ID (`ownerOf` + `tokenURI` on public RPCs).
- Connects a wallet (RainbowKit + wagmi) on Ethereum, Arbitrum, Base, and Degen.
- Lists, buys, and cancels v3 claim NFTs on `PoidhClaimMarket` when a per-chain address is configured. Listings are read from the contract, not faked.

## Native market

`contracts/src/PoidhClaimMarket.sol` is a per-chain escrow market for **one** canonical POIDH claim NFT collection:

- `list` — owner or approved operator; market must be approved; NFT moves into escrow
- `buy` — pay the exact native price (ETH / DEGEN); NFT transfers to buyer; seller is paid
- `cancel` — seller only; NFT returns
- Fee defaults to **0**. poidh’s 2.5% is a bounty-accept fee, not a secondary-sale fee. An admin can set a fee later (max 10%).

Contracts in this PR are **not** deployed to mainnet / production. The UI works against `NEXT_PUBLIC_MARKET_*` and says so honestly when those env vars are empty.

### Deploy later (not from this PR)

```bash
cd contracts
forge install
forge test

POIDH_NFT=0x... MARKET_OWNER=0x... \
  forge script script/Deploy.s.sol:DeployPoidhClaimMarket --rpc-url $RPC_URL --broadcast
```

Canonical NFT addresses:

- Ethereum `1`: `0x9c5f45d5e1382e4058d334d93c6c01442012a4d9`
- Arbitrum `42161` / Base `8453`: `0x27e117cc9a8da363442e7bd0618939e3eeeacf6a`
- Degen `666666666`: `0x39F04b7897DCAf9Dc454E433F43Fb1C3bB528E11`

Then set:

```bash
NEXT_PUBLIC_MARKET_ETHEREUM=0x...
NEXT_PUBLIC_MARKET_ARBITRUM=0x...
NEXT_PUBLIC_MARKET_BASE=0x...
NEXT_PUBLIC_MARKET_DEGEN=0x...
```

See `.env.example`.

## WalletConnect

```bash
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
```

Get a project id from [WalletConnect Cloud](https://cloud.walletconnect.com). If unset, **connect** explains the missing config; an injected browser wallet can still connect.

## Run locally

```bash
npm install
npm run dev
```

## Verify

```bash
npm run typecheck
npm run build
cd contracts && forge install && forge test
```
