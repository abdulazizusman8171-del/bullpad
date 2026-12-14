import Link from "next/link";
import CoinCard from "@/components/CoinCard";
import GameLinkBox from "@/components/GameLinkBox";
import { listCoins } from "@/lib/coins";
import { DEV_SHARE_BPS, LAUNCH_FEE_SOL } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [trending, fresh] = await Promise.all([
    listCoins({ sort: "volume", limit: 6 }).catch(() => []),
    listCoins({ sort: "new", limit: 6 }).catch(() => []),
  ]);

  return (
    <div className="space-y-14">
      <section className="pt-6 text-center sm:pt-12">
        <p className="mx-auto mb-4 w-fit rounded-full border border-ink-700 bg-ink-900 px-3 py-1 text-xs text-zinc-400">
          🐂 One coin per game · {DEV_SHARE_BPS / 100}% of creator fees go to the developer
        </p>
        <h1 className="mx-auto max-w-3xl font-display text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">
          Turn any Roblox game into a <span className="text-lime-400">coin</span>.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-zinc-400">
          Paste a game link, launch on Pump.fun in one click. When the game&apos;s developer verifies, the coin goes
          Official and they collect the fees.
        </p>
        <div className="mx-auto mt-8 max-w-2xl">
          <GameLinkBox />
          <p className="mt-2 text-xs text-zinc-500">Launch fee {LAUNCH_FEE_SOL} SOL · no other costs</p>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          ["1. Paste", "Drop any roblox.com/games link. We pull the name, icon and live player stats."],
          ["2. Launch", "Pick a ticker and launch on Pump.fun. One coin per game — no copycats."],
          ["3. Developers earn", "The developer verifies ownership with a code in their game description and claims the fees."],
        ].map(([t, d]) => (
          <div key={t} className="card p-5">
            <div className="font-bold text-lime-400">{t}</div>
            <p className="mt-1 text-sm text-zinc-400">{d}</p>
          </div>
        ))}
      </section>

      <CoinSection title="🔥 Trending" href="/coins?sort=volume" coins={trending} />
      <CoinSection title="✨ Just launched" href="/coins?sort=new" coins={fresh} />

      <section className="card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold">Made a Roblox game?</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Verify in two minutes, make your coin Official, and claim {DEV_SHARE_BPS / 100}% of its creator fees.
          </p>
        </div>
        <Link href="/developers" className="btn-primary">
          Claim as developer
        </Link>
      </section>
    </div>
  );
}

function CoinSection({ title, href, coins }: { title: string; href: string; coins: Awaited<ReturnType<typeof listCoins>> }) {
  return (
    <section>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="text-xl font-bold">{title}</h2>
        <Link href={href} className="text-sm text-zinc-400 hover:text-lime-400">
          View all →
        </Link>
      </div>
      {coins.length === 0 ? (
        <div className="card p-8 text-center text-sm text-zinc-500">No coins yet. Be the first to launch one.</div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {coins.map((c) => (
            <CoinCard key={c.mint} coin={c} />
          ))}
        </div>
      )}
    </section>
  );
}
