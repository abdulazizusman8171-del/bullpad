import "server-only";
import type { Coin } from "@prisma/client";
import { db } from "./db";
import { getMarkets, type Market } from "./market";

export type CoinView = {
  mint: string;
  name: string;
  symbol: string;
  description: string;
  imageUri: string;
  website: string | null;
  twitter: string | null;
  telegram: string | null;
  creator: string;
  createdAt: string;
  market: Market;
};

function toView(c: Coin, market: Market): CoinView {
  return {
    mint: c.mint,
    name: c.name,
    symbol: c.symbol,
    description: c.description,
    imageUri: c.imageUri,
    website: c.website,
    twitter: c.twitter,
    telegram: c.telegram,
    creator: c.creator,
    createdAt: c.createdAt.toISOString(),
    market,
  };
}

export async function listCoins(
  opts: { sort?: "new" | "volume" | "mcap"; q?: string; creator?: string; limit?: number } = {},
) {
  const coins = await db.coin.findMany({
    where: {
      hidden: false,
      ...(opts.creator ? { creator: opts.creator } : {}),
      ...(opts.q
        ? {
            OR: [
              { name: { contains: opts.q, mode: "insensitive" } },
              { symbol: { contains: opts.q, mode: "insensitive" } },
              { mint: opts.q },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: opts.sort === "new" || !opts.sort ? opts.limit ?? 60 : 200,
  });
  const markets = await getMarkets(coins.map((c) => c.mint));
  let views = coins.map((c) => toView(c, markets[c.mint]));
  if (opts.sort === "volume") views.sort((a, b) => (b.market.volume24h ?? 0) - (a.market.volume24h ?? 0));
  if (opts.sort === "mcap") views.sort((a, b) => (b.market.marketCap ?? 0) - (a.market.marketCap ?? 0));
  views = views.slice(0, opts.limit ?? 60);
  return views;
}

export async function getCoin(mint: string): Promise<CoinView | null> {
  const c = await db.coin.findUnique({ where: { mint } });
  if (!c || c.hidden) return null;
  const markets = await getMarkets([c.mint]);
  return toView(c, markets[c.mint]);
}

export async function platformStats() {
  const [coins, creators] = await Promise.all([
    db.coin.count({ where: { hidden: false } }),
    db.coin.groupBy({ by: ["creator"], where: { hidden: false } }).then((r) => r.length),
  ]);
  return { coins, creators };
}
