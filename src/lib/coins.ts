import "server-only";
import { db } from "./db";
import { getMarkets, type Market } from "./market";

export type CoinView = {
  mint: string;
  name: string;
  symbol: string;
  description: string;
  imageUri: string;
  universeId: string;
  placeId: string;
  gameName: string;
  creatorName: string;
  createdAt: string;
  official: boolean;
  market: Market;
};

export async function verifiedUniverses(universeIds: string[]) {
  if (universeIds.length === 0) return new Set<string>();
  const rows = await db.verification.findMany({
    where: { universeId: { in: universeIds }, status: "verified" },
    select: { universeId: true },
  });
  return new Set(rows.map((r) => r.universeId));
}

export async function listCoins(opts: { sort?: "new" | "volume" | "mcap"; q?: string; limit?: number } = {}) {
  const coins = await db.coin.findMany({
    where: opts.q
      ? {
          OR: [
            { name: { contains: opts.q, mode: "insensitive" } },
            { symbol: { contains: opts.q.toUpperCase() } },
            { gameName: { contains: opts.q, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: opts.sort === "new" || !opts.sort ? opts.limit ?? 60 : 200,
  });
  const [markets, verified] = await Promise.all([
    getMarkets(coins.map((c) => c.mint)),
    verifiedUniverses(coins.map((c) => c.universeId)),
  ]);
  let views: CoinView[] = coins.map((c) => ({
    mint: c.mint,
    name: c.name,
    symbol: c.symbol,
    description: c.description,
    imageUri: c.imageUri,
    universeId: c.universeId,
    placeId: c.placeId,
    gameName: c.gameName,
    creatorName: c.creatorName,
    createdAt: c.createdAt.toISOString(),
    official: verified.has(c.universeId),
    market: markets[c.mint],
  }));
  if (opts.sort === "volume") views.sort((a, b) => (b.market.volume24h ?? 0) - (a.market.volume24h ?? 0));
  if (opts.sort === "mcap") views.sort((a, b) => (b.market.marketCap ?? 0) - (a.market.marketCap ?? 0));
  views = views.slice(0, opts.limit ?? 60);
  return views;
}

export async function getCoin(mint: string): Promise<CoinView | null> {
  const c = await db.coin.findUnique({ where: { mint } });
  if (!c) return null;
  const [markets, verified] = await Promise.all([getMarkets([c.mint]), verifiedUniverses([c.universeId])]);
  return {
    mint: c.mint,
    name: c.name,
    symbol: c.symbol,
    description: c.description,
    imageUri: c.imageUri,
    universeId: c.universeId,
    placeId: c.placeId,
    gameName: c.gameName,
    creatorName: c.creatorName,
    createdAt: c.createdAt.toISOString(),
    official: verified.has(c.universeId),
    market: markets[c.mint],
  };
}
