# POIDHMP

Standalone discovery marketplace for canonical POIDH v3 claim NFTs, hosted at `poidhmp.arcabot.ai`.

This is a front for official POIDH inventory. It does **not** list, escrow, or move money.

## What it does

- Browses official POIDH claim inventory from `https://indexer.poidh.xyz/claim/:chainId`, plus the existing Railway cache when configured.
- Distinguishes minted v3 claim NFTs from legacy / indexed claims.
- Looks up a claim NFT by chain + token ID (`ownerOf` + `tokenURI` on public RPCs).
- Resolves HTTP / IPFS / Arweave metadata and proof images.
- Links each claim to the explorer, OpenSea when available, and the matching bounty on [poidh.xyz](https://poidh.xyz).
- Connects a wallet (RainbowKit + wagmi, same four chains as poidh.xyz) so you can switch networks and filter **my claims**.

This does **not** list, escrow, or check out. Buy/sell stays later.

## WalletConnect

Copy `.env.example` and set:

```bash
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
```

Get a project id from [WalletConnect Cloud](https://cloud.walletconnect.com). Do not reuse another app's id.

If the env var is missing, the app still builds and the **connect** button explains the missing config. An injected browser wallet can still connect so local browse works.

## Run locally

```bash
npm install
npm run dev
```

Open the local Next.js URL printed by the terminal.

## Verify

```bash
npm run typecheck
npm run build
```

## Canonical POIDH v3 NFT contracts

Aligned with [picsoritdidnthappen/poidh-app](https://github.com/picsoritdidnthappen/poidh-app):

- Ethereum / `mainnet` (`1`): `0x9c5f45d5e1382e4058d334d93c6c01442012a4d9`
- Arbitrum (`42161`): `0x27e117cc9a8da363442e7bd0618939e3eeeacf6a`
- Base (`8453`): `0x27e117cc9a8da363442e7bd0618939e3eeeacf6a`
- Degen (`666666666`): `0x39F04b7897DCAf9Dc454E433F43Fb1C3bB528E11`

Bounty links use official poidh.xyz slugs and V2 frontend ID offsets (`mainnet` 0, Arbitrum 180, Base 986, Degen 1197).
