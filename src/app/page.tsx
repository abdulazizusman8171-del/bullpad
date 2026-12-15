import Link from "next/link";
import CoinCard from "@/components/CoinCard";
import { listCoins, platformStats } from "@/lib/coins";
import { LAUNCH_FEE_SOL } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [trending, fresh, stats] = await Promise.all([
    listCoins({ sort: "volume", limit: 6 }).catch(() => []),
    listCoins({ sort: "new", limit: 6 }).catch(() => []),
    platformStats().catch(() => ({ coins: 0, creators: 0 })),
  ]);

  return (
    <div className="space-y-14">
      <section className="pt-6 text-center sm:pt-12">
        <p className="mx-auto mb-4 w-fit rounded-full border border-ink-700 bg-ink-900 px-3 py-1 text-xs text-zinc-400">
          🐂 Your wallet, your coin, your creator fees
        </p>
        <h1 className="mx-auto max-w-3xl font-display text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">
          Launch a memecoin in <span className="text-lime-400">30 seconds</span>.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-zinc-400">
          Name it, add an image, launch on Pump.fun straight from your wallet. You&apos;re the creator on-chain, so the
          creator fees go to you — not to us.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/launch" className="btn-primary w-full !px-8 !py-3.5 !text-base sm:w-auto">
            Launch a coin →
          </Link>
          <Link href="/coins?sort=volume" className="btn-ghost w-full !px-8 !py-3.5 !text-base sm:w-auto">
            Explore coins
          </Link>
        </div>
        <p className="mt-3 text-xs text-zinc-500">
          {LAUNCH_FEE_SOL} SOL launch fee · {stats.coins} coins launched by {stats.creators} creators
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          ["Self-custody", "Your wallet signs and owns the launch. BullPad never holds your keys or your coin."],
          ["You keep the fees", "You're the Pump.fun creator, so creator fees from every trade go straight to you."],
          ["Built to be found", "Trending and new feeds, search, live charts and a creator page for every wallet."],
        ].map(([t, d]) => (
          <div key={t} className="card p-5">
            <div className="font-bold text-lime-400">{t}</div>
            <p className="mt-1 text-sm text-zinc-400">{d}</p>
          </div>
        ))}
      </section>

      <CoinSection title="🔥 Trending" href="/coins?sort=volume" coins={trending} />
      <CoinSection title="✨ Just launched" href="/coins?sort=new" coins={fresh} />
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
        <div className="card p-8 text-center text-sm text-zinc-500">
          No coins yet.{" "}
          <Link href="/launch" className="text-lime-400 hover:underline">
            Be the first to launch one.
          </Link>
        </div>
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
