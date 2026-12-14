/* eslint-disable @next/next/no-img-element */
import { notFound } from "next/navigation";
import Link from "next/link";
import { getCoin } from "@/lib/coins";
import { getGame } from "@/lib/roblox";
import { devBalance } from "@/lib/fees";
import { OfficialBadge } from "@/components/CoinCard";
import CopyButton from "@/components/CopyButton";
import { compact, pct } from "@/lib/format";
import { DEV_SHARE_BPS } from "@/lib/config";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { mint: string } }) {
  const coin = await getCoin(params.mint).catch(() => null);
  return coin ? { title: `${coin.name} ($${coin.symbol})`, openGraph: { images: [coin.imageUri] } } : {};
}

export default async function CoinPage({ params }: { params: { mint: string } }) {
  const coin = await getCoin(params.mint);
  if (!coin) notFound();
  const [game, balance] = await Promise.all([getGame(coin.universeId).catch(() => null), devBalance(coin.universeId)]);
  const m = coin.market;
  const likeRatio = game && game.upVotes + game.downVotes > 0 ? (game.upVotes / (game.upVotes + game.downVotes)) * 100 : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <div className="card flex flex-col gap-4 p-5 sm:flex-row">
          <img src={coin.imageUri} alt="" className="h-28 w-28 rounded-2xl bg-ink-800 object-cover" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black">{coin.name}</h1>
              <span className="font-mono text-zinc-400">${coin.symbol}</span>
              <OfficialBadge official={coin.official} />
            </div>
            <p className="mt-2 text-sm text-zinc-400">{coin.description}</p>
            <div className="mt-3 flex items-center gap-2 font-mono text-xs text-zinc-500">
              <span className="truncate">{coin.mint}</span>
              <CopyButton text={coin.mint} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Market cap" value={compact(m.marketCap, "$")} />
          <Stat label="24h volume" value={compact(m.volume24h, "$")} />
          <Stat label="Price" value={m.priceUsd ? `$${m.priceUsd.toPrecision(3)}` : "—"} />
          <Stat
            label="24h change"
            value={pct(m.change24h)}
            tone={m.change24h === null ? undefined : m.change24h >= 0 ? "up" : "down"}
          />
        </div>

        <div className="card overflow-hidden">
          <iframe
            title="Chart"
            src={`https://dexscreener.com/solana/${coin.mint}?embed=1&theme=dark&info=0&trades=0`}
            className="h-[420px] w-full"
            loading="lazy"
          />
        </div>
      </div>

      <aside className="space-y-4">
        <div className="card space-y-2 p-4">
          <a href={`https://pump.fun/coin/${coin.mint}`} target="_blank" rel="noreferrer" className="btn-primary w-full">
            Trade on Pump.fun ↗
          </a>
          <a href={`https://solscan.io/token/${coin.mint}`} target="_blank" rel="noreferrer" className="btn-ghost w-full">
            View on Solscan ↗
          </a>
        </div>

        {game && (
          <div className="card p-4">
            <div className="flex items-center gap-3">
              {game.iconUrl && <img src={game.iconUrl} alt="" className="h-12 w-12 rounded-lg" />}
              <div className="min-w-0">
                <a href={game.url} target="_blank" rel="noreferrer" className="block truncate font-bold hover:text-lime-400">
                  {game.name} ↗
                </a>
                <div className="text-xs text-zinc-400">by {game.creatorName}</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <Mini label="Playing now" value={compact(game.playing)} />
              <Mini label="Visits" value={compact(game.visits)} />
              <Mini label="Favorites" value={compact(game.favorites)} />
              <Mini label="Likes" value={likeRatio === null ? "—" : `${likeRatio.toFixed(0)}%`} />
            </div>
          </div>
        )}

        <div className="card p-4 text-sm">
          <div className="font-bold">Developer fees</div>
          <p className="mt-1 text-zinc-400">
            {DEV_SHARE_BPS / 100}% of this coin&apos;s creator fees belong to the game&apos;s developer.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Mini label="Earned" value={`${balance.accrued.toFixed(3)} SOL`} />
            <Mini label="Paid out" value={`${balance.paid.toFixed(3)} SOL`} />
          </div>
          {!coin.official && (
            <Link href="/developers" className="mt-3 block text-lime-400 hover:underline">
              Are you the developer? Verify to claim →
            </Link>
          )}
        </div>
      </aside>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "up" | "down" }) {
  return (
    <div className="card p-3">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className={`mt-1 text-lg font-bold ${tone === "up" ? "text-lime-400" : tone === "down" ? "text-rose-400" : ""}`}>
        {value}
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-ink-800 px-3 py-2">
      <div className="text-[11px] text-zinc-500">{label}</div>
      <div className="font-semibold">{value}</div>
    </div>
  );
}
