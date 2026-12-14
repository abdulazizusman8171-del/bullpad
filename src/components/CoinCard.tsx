/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { CoinView } from "@/lib/coins";
import { compact, pct, timeAgo } from "@/lib/format";

export function OfficialBadge({ official }: { official: boolean }) {
  return official ? (
    <span className="badge-official" title="The game's developer verified this coin and receives its fees">
      ✓ Official
    </span>
  ) : (
    <span className="badge-fan" title="Launched by fans. Fees are held for the developer until they verify.">
      Fan coin
    </span>
  );
}

export default function CoinCard({ coin }: { coin: CoinView }) {
  const change = coin.market.change24h;
  return (
    <Link href={`/coin/${coin.mint}`} className="card group flex gap-3 p-3 transition hover:border-lime-400/50">
      <img src={coin.imageUri} alt="" className="h-20 w-20 shrink-0 rounded-xl bg-ink-800 object-cover" loading="lazy" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-bold">{coin.name}</span>
          <span className="shrink-0 font-mono text-xs text-zinc-400">${coin.symbol}</span>
        </div>
        <div className="mt-0.5 truncate text-xs text-zinc-400">
          🎮 {coin.gameName} · by {coin.creatorName}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <OfficialBadge official={coin.official} />
          <span className="text-zinc-300">MC {compact(coin.market.marketCap, "$")}</span>
          <span className="text-zinc-400">Vol {compact(coin.market.volume24h, "$")}</span>
          {change !== null && (
            <span className={change >= 0 ? "text-lime-400" : "text-rose-400"}>{pct(change)}</span>
          )}
          <span className="ml-auto text-zinc-500">{timeAgo(coin.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}
