# BullPad 🐂 — bullpad.memes

Launch a Solana memecoin on Pump.fun in about 30 seconds, straight from your own wallet. You're the creator on-chain, so the creator fees go to you.

## Why it's different

| | Typical launchpad | BullPad |
|---|---|---|
| Who owns the launch | The platform's wallet creates the coin | **Your wallet** signs and creates it |
| Creator fees | Kept or redistributed by the platform | Go **directly to the creator** through Pump.fun |
| Keys on the server | A hot wallet that can be hacked | **None.** The server only knows a public address for fees. |
| Discovery | Basic list | Trending and new feeds, search by name, ticker or contract address, creator pages, live charts |
| Payments | — | Launch fee checked on-chain; each payment launches exactly one coin; a failed launch never charges twice |
| Moderation | — | Admin can hide scam or spam coins from the site |

## Stack

Next.js 14 (App Router) · TypeScript · Tailwind · Prisma + Postgres · Solana wallet adapter · PumpPortal Local Transaction API · Pinata (IPFS) · DexScreener API.

## How a launch works

1. **Pay.** The creator's wallet sends the launch fee (default 0.02 SOL) to the platform wallet.
2. **Prepare** (`/api/launch/prepare`). The server checks the payment on-chain, uploads the image and metadata to IPFS, and gets an unsigned create transaction from PumpPortal with the creator as the coin's creator.
3. **Sign.** The browser generates the mint keypair, signs with it, and the creator's wallet signs and sends the transaction. An optional first buy is included.
4. **Register** (`/api/launch/register`). The server confirms the transaction on-chain and lists the coin.

If anything fails after paying, the payment is saved in the browser and on the server, so the next try doesn't charge again.

## Pages

| Page | Purpose |
|---|---|
| `/` | Hero, stats, trending and newest coins |
| `/coins` | All coins: sort by new, volume or market cap; search |
| `/launch` | Launch form |
| `/coin/[mint]` | Coin page: stats, chart, socials, creator |
| `/creator/[wallet]` | Every coin a wallet launched |
| `/admin` | Hide or unhide coins (needs `ADMIN_TOKEN`) |
| `/terms` | Terms & risks template |

## Run locally

```bash
npm install
cp .env.example .env        # fill in DATABASE_URL at minimum
npx prisma db push
npm run dev                 # http://localhost:3000
```

## Environment variables

| Name | What it is |
|---|---|
| `DATABASE_URL` | Postgres connection (Vercel → Storage → Prisma Postgres sets it) |
| `NEXT_PUBLIC_PLATFORM_WALLET` | Public address that receives launch fees |
| `NEXT_PUBLIC_LAUNCH_FEE_SOL` | Launch fee, default 0.02 |
| `SOLANA_RPC` | Private RPC URL (Helius etc.) used by the server |
| `NEXT_PUBLIC_SOLANA_RPC` | RPC used by the browser |
| `PINATA_JWT` | Pinata API JWT for image and metadata uploads |
| `ADMIN_TOKEN` | Password for `/admin` |
| `NEXT_PUBLIC_SITE_URL` | Your site's address |

Without the Solana and Pinata variables, the site runs in browse-only mode and launching shows "not configured".

## Deploy (Vercel)

1. Import the repo in Vercel.
2. Add Prisma Postgres from the Storage tab. This sets `DATABASE_URL`.
3. Add the other variables, then deploy. Tables are created automatically during the build.

## Before going live

- Do a few real launches with small amounts. Pump.fun and PumpPortal change their APIs often.
- Use a public RPC with good limits for the browser, or proxy it.
- Replace the in-memory rate limiter in `src/lib/api.ts` with Redis or Upstash if you run more than one server instance.
- Have a lawyer review `/terms`.
