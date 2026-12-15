import { notFound } from "next/navigation";
import CoinCard from "@/components/CoinCard";
import CopyButton from "@/components/CopyButton";
import { listCoins } from "@/lib/coins";
import { isValidPubkey } from "@/lib/solana";
import { shortAddr } from "@/lib/format";

export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { wallet: string } }) {
  return { title: `Creator ${shortAddr(params.wallet)}` };
}

export default async function CreatorPage({ params }: { params: { wallet: string } }) {
  if (!isValidPubkey(params.wallet)) notFound();
  const coins = await listCoins({ creator: params.wallet, limit: 100 }).catch(() => []);

  return (
    <div>
      <div className="card flex flex-wrap items-center gap-3 p-5">
        <div className="grid h-12 w-12 place-items-center rounded-full bg-lime-400/15 text-xl">🐂</div>
        <div className="min-w-0">
          <div className="text-xs text-zinc-500">Creator</div>
          <div className="flex items-center gap-2 font-mono text-sm">
            <span className="truncate">{params.wallet}</span>
            <CopyButton text={params.wallet} />
          </div>
        </div>
        <div className="ml-auto text-right">
          <div className="text-2xl font-black">{coins.length}</div>
          <div className="text-xs text-zinc-500">coins launched</div>
        </div>
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {coins.map((c) => (
          <CoinCard key={c.mint} coin={c} />
        ))}
      </div>
      {coins.length === 0 && <div className="card mt-6 p-10 text-center text-zinc-500">No coins from this wallet yet.</div>}
    </div>
  );
}
