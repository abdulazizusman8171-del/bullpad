import Link from "next/link";
import CoinCard from "@/components/CoinCard";
import { listCoins } from "@/lib/coins";

export const dynamic = "force-dynamic";
export const metadata = { title: "Coins" };

const sorts = [
  { key: "new", label: "New" },
  { key: "volume", label: "Volume" },
  { key: "mcap", label: "Market cap" },
] as const;

export default async function CoinsPage({ searchParams }: { searchParams: { sort?: string; q?: string } }) {
  const sort = (sorts.find((s) => s.key === searchParams.sort)?.key ?? "new") as "new" | "volume" | "mcap";
  const q = searchParams.q?.slice(0, 60);
  const coins = await listCoins({ sort, q, limit: 60 }).catch(() => []);

  return (
    <div>
      <h1 className="text-3xl font-black">Coins</h1>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex gap-1 rounded-xl border border-ink-700 bg-ink-900 p-1">
          {sorts.map((s) => (
            <Link
              key={s.key}
              href={`/coins?sort=${s.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={`rounded-lg px-3 py-1.5 text-sm ${sort === s.key ? "bg-lime-400 font-semibold text-ink-950" : "text-zinc-400"}`}
            >
              {s.label}
            </Link>
          ))}
        </div>
        <form className="flex-1" action="/coins">
          <input type="hidden" name="sort" value={sort} />
          <input name="q" defaultValue={q} className="input" placeholder="Search name, ticker or contract address" />
        </form>
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {coins.map((c) => (
          <CoinCard key={c.mint} coin={c} />
        ))}
      </div>
      {coins.length === 0 && <div className="card mt-6 p-10 text-center text-zinc-500">No coins found.</div>}
    </div>
  );
}
