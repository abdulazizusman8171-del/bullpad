/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { CoinView } from "@/lib/coins";
import { compact, pct, shortAddr, timeAgo } from "@/lib/format";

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
        <div className="mt-0.5 line-clamp-1 text-xs text-zinc-400">{coin.description || "No description"}</div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="text-zinc-300">MC {compact(coin.market.marketCap, "$")}</span>
          <span className="text-zinc-400">Vol {compact(coin.market.volume24h, "$")}</span>
          {change !== null && <span className={change >= 0 ? "text-lime-400" : "text-rose-400"}>{pct(change)}</span>}
          <span className="font-mono text-zinc-500">by {shortAddr(coin.creator)}</span>
          <span className="ml-auto text-zinc-500">{timeAgo(coin.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}
