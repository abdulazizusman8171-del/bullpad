# BullPad — bullpad.memes

Launch a Pump.fun coin for any Roblox game. One coin per game. Game developers verify ownership and collect 80% of the coin's creator fees.

## What makes it better than RobloxPad

| | RobloxPad | BullPad |
|---|---|---|
| Developer consent | Coins launched with no proof | **Fan coin** vs **✓ Official** badge; developers verify with a code in their Roblox game description |
| Copycats | Several coins per game possible | **One coin per game**, enforced in the database |
| Fees | Split and claim process not explained | Public split (`NEXT_PUBLIC_DEV_SHARE_BPS`), per-game balance, claim history with payout links |
| Game data | Link only | Live players, visits, favorites, like ratio from Roblox |
| Market data | — | Market cap, 24h volume/change, embedded chart (DexScreener) |
| Payments | — | Launch fee checked on-chain; each payment signature can only be used once; a failed launch never charges twice |

## Stack

Next.js 14 (App Router) · TypeScript · Tailwind · Prisma + Postgres · Solana wallet adapter · PumpPortal Local Transaction API · Pinata (IPFS) · Roblox public APIs · DexScreener API.

## How a launch works

1. The user pastes a Roblox link. `/api/roblox/game` returns game info and whether it already has a coin.
2. The user's wallet sends the launch fee (default 0.03 SOL) to the platform wallet.
3. `/api/launch` verifies that payment on-chain, uploads the image and metadata to IPFS through Pinata, then asks PumpPortal for a create transaction.
4. The server signs it with the new mint key and the **platform wallet**, so the platform is the Pump.fun creator and the creator fees go to it.
5. The coin is saved. If anything fails after the payment, the payment is released and the next try reuses it.

## How developer fees work

1. **Verify.** The developer connects their payout wallet on `/developers`, signs a free message and gets a code like `BULLPAD-1A2B3C4D`. They paste the code into the game description on Roblox. BullPad reads the live description, and if the code is there, the game is verified and its coin turns Official.
2. **Accrue.** The admin claims creator fees on Pump.fun, then records them per coin at `/admin`. The developer's share is calculated automatically.
3. **Claim.** The developer clicks Claim, which requires a signed message from the verified wallet. The admin sends the SOL and marks the claim paid with the transaction signature, which the developer can see.

Payouts are done by hand on purpose, so the server never sends funds automatically. You can automate this later.

## Setup

```bash
npm install
cp .env.example .env        # then fill it in (see below)
npx prisma db push          # creates the tables (needs a Postgres DATABASE_URL)
npm run dev                 # http://localhost:3000
```

Fill in `.env`:

- `PLATFORM_SECRET_KEY`: base58 secret key of a **new** wallet used only for this. Fund it with about 0.1 SOL. It pays the on-chain creation cost, which the launch fee covers.
- `SOLANA_RPC`: a private RPC endpoint (Helius, QuickNode, Triton). Keep the public one for `NEXT_PUBLIC_SOLANA_RPC`.
- `PINATA_JWT`: from pinata.cloud, under API Keys.
- `ADMIN_TOKEN`: a long random string. Generate one with `openssl rand -hex 32`.

## Deploy (Vercel)

1. Import the repo in Vercel.
2. In the project's **Storage** tab, create a Postgres (Neon) database and connect it. This sets `DATABASE_URL`.
3. Add the other variables from `.env.example` (optional for a browse-only demo).
4. Deploy. Tables are created automatically during the build.
5. Point bullpad.memes at Vercel.

## Pages and API

| Page | Purpose |
|---|---|
| `/` | Hero, paste link, trending and newest coins |
| `/coins` | All coins: sort by new, volume or market cap; search |
| `/launch` | Launch flow |
| `/coin/[mint]` | Coin page: stats, chart, game stats, developer fees |
| `/developers` | Verify games, view balances, claim |
| `/admin` | Record fees, settle claims (needs `ADMIN_TOKEN`) |
| `/g/[universeId]` | Permanent link stored in coin metadata → coin page |

API routes live under `src/app/api/*`. Each file explains what it does at the top.

## Before going live

- Run a few real launches with small amounts on mainnet. Pump.fun and PumpPortal change their APIs often.
- Don't redirect these coins' creator fees on Pump.fun. The app expects them in the platform wallet, and Pump.fun only allows one change per coin.
- Replace the in-memory rate limiter in `src/lib/api.ts` with Redis or Upstash if you run more than one server instance.
- Have a lawyer review `/terms`. Don't use Roblox logos in the branding.
