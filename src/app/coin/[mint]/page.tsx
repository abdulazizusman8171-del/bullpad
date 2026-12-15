/* eslint-disable @next/next/no-img-element */
import { notFound } from "next/navigation";
import Link from "next/link";
import { getCoin } from "@/lib/coins";
import CopyButton from "@/components/CopyButton";
import { compact, pct, shortAddr, timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { mint: string } }) {
  const coin = await getCoin(params.mint).catch(() => null);
  return coin ? { title: `${coin.name} ($${coin.symbol})`, openGraph: { images: [coin.imageUri] } } : {};
}

export default async function CoinPage({ params }: { params: { mint: string } }) {
  const coin = await getCoin(params.mint);
  if (!coin) notFound();
  const m = coin.market;
  const links = [
    coin.website && { label: "Website", href: coin.website },
    coin.twitter && { label: "X", href: coin.twitter },
    coin.telegram && { label: "Telegram", href: coin.telegram },
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <div className="card flex flex-col gap-4 p-5 sm:flex-row">
          <img src={coin.imageUri} alt="" className="h-28 w-28 rounded-2xl bg-ink-800 object-cover" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black">{coin.name}</h1>
              <span className="font-mono text-zinc-400">${coin.symbol}</span>
            </div>
            {coin.description && <p className="mt-2 whitespace-pre-line text-sm text-zinc-400">{coin.description}</p>}
            {links.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {links.map((l) => (
                  <a key={l.label} href={l.href} target="_blank" rel="noreferrer nofollow" className="rounded-lg border border-ink-600 px-2.5 py-1 text-xs hover:border-lime-400">
                    {l.label} ↗
                  </a>
                ))}
              </div>
            )}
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
          <Stat label="24h change" value={pct(m.change24h)} tone={m.change24h === null ? undefined : m.change24h >= 0 ? "up" : "down"} />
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

        <div className="card p-4 text-sm">
          <div className="text-xs text-zinc-500">Creator</div>
          <Link href={`/creator/${coin.creator}`} className="mt-1 block font-mono font-semibold hover:text-lime-400">
            {shortAddr(coin.creator)} →
          </Link>
          <div className="mt-3 text-xs text-zinc-500">Launched {timeAgo(coin.createdAt)}</div>
          <p className="mt-3 rounded-lg bg-ink-800 p-3 text-xs text-zinc-400">
            The creator&apos;s wallet launched this coin and receives its Pump.fun creator fees. BullPad doesn&apos;t
            control the coin.
          </p>
        </div>
      </aside>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "up" | "down" }) {
  return (
    <div className="card p-3">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className={`mt-1 text-lg font-bold ${tone === "up" ? "text-lime-400" : tone === "down" ? "text-rose-400" : ""}`}>{value}</div>
    </div>
  );
}
