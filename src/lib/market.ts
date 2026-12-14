import "server-only";

export type Market = {
  priceUsd: number | null;
  marketCap: number | null;
  volume24h: number | null;
  change24h: number | null;
  pairUrl: string | null;
};

const EMPTY: Market = { priceUsd: null, marketCap: null, volume24h: null, change24h: null, pairUrl: null };

/** Batch market data from DexScreener (public, up to 30 mints per call). Never throws. */
export async function getMarkets(mints: string[]): Promise<Record<string, Market>> {
  const out: Record<string, Market> = {};
  for (const m of mints) out[m] = { ...EMPTY };
  for (let i = 0; i < mints.length; i += 30) {
    const chunk = mints.slice(i, i + 30);
    try {
      const res = await fetch(`https://api.dexscreener.com/tokens/v1/solana/${chunk.join(",")}`, {
        next: { revalidate: 30 },
      });
      if (!res.ok) continue;
      const pairs = (await res.json()) as any[];
      for (const p of pairs) {
        const mint = p?.baseToken?.address;
        if (!mint || !(mint in out)) continue;
        // Keep the most liquid pair per mint.
        const cur = out[mint];
        const vol = p.volume?.h24 ?? 0;
        if (cur.volume24h !== null && cur.volume24h >= vol) continue;
        out[mint] = {
          priceUsd: p.priceUsd ? Number(p.priceUsd) : null,
          marketCap: p.marketCap ?? p.fdv ?? null,
          volume24h: vol,
          change24h: p.priceChange?.h24 ?? null,
          pairUrl: p.url ?? null,
        };
      }
    } catch {
      /* market data is optional */
    }
  }
  return out;
}
