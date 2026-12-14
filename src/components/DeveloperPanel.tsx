"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import bs58 from "bs58";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { walletProofMessage } from "@/lib/config";
import CopyButton from "./CopyButton";

type Balance = { accrued: number; paid: number; pending: number; available: number };
type MyGame = {
  universeId: string;
  gameName: string;
  coin: { mint: string; symbol: string } | null;
  balance: Balance;
  claims: { id: string; amountSol: number; status: string; payoutTx: string | null; createdAt: string }[];
};
type Pending = { id: string; gameName: string; code: string };

export default function DeveloperPanel() {
  const { publicKey, signMessage } = useWallet();
  const { setVisible } = useWalletModal();
  const wallet = publicKey?.toBase58();

  const [games, setGames] = useState<MyGame[]>([]);
  const [pending, setPending] = useState<Pending[]>([]);
  const [gameUrl, setGameUrl] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!wallet) return;
    const res = await fetch(`/api/claims?wallet=${wallet}`);
    const data = await res.json();
    if (res.ok) {
      setGames(data.games);
      setPending(data.pending);
    }
  }, [wallet]);

  useEffect(() => {
    load();
  }, [load]);

  async function sign(action: string, subject: string) {
    if (!signMessage || !wallet) throw new Error("Your wallet doesn't support message signing");
    const ts = Date.now();
    const sig = await signMessage(new TextEncoder().encode(walletProofMessage(action, subject, wallet, ts)));
    return { ts, signature: bs58.encode(sig) };
  }

  async function startVerify(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      // The server needs the universe id for the signed message, so look the game up first.
      const look = await fetch(`/api/roblox/game?url=${encodeURIComponent(gameUrl)}`).then((r) => r.json());
      if (look.error) throw new Error(look.error);
      const proof = await sign("verify-game", look.game.universeId);
      const res = await fetch("/api/verify/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ gameUrl, wallet, ...proof }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setGameUrl("");
      await load();
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setBusy(false);
    }
  }

  async function check(id: string) {
    setMsg(null);
    setBusy(true);
    try {
      const res = await fetch("/api/verify/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsg(data.verified ? { tone: "ok", text: "Verified! You can remove the code from your description now." } : { tone: "err", text: data.message });
      await load();
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setBusy(false);
    }
  }

  async function claim(universeId: string) {
    setMsg(null);
    setBusy(true);
    try {
      const proof = await sign("claim-fees", universeId);
      const res = await fetch("/api/claims", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ universeId, wallet, ...proof }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsg({ tone: "ok", text: `Claim for ${data.claim.amountSol.toFixed(4)} SOL submitted. Payouts are usually sent within 24h.` });
      await load();
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setBusy(false);
    }
  }

  if (!wallet) {
    return (
      <div className="card p-8 text-center">
        <p className="text-zinc-400">Connect the wallet you want your fees paid to.</p>
        <button className="btn-primary mt-4" onClick={() => setVisible(true)}>
          Connect wallet
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {msg && (
        <div className={`card p-3 text-sm ${msg.tone === "ok" ? "border-lime-400/40 text-lime-400" : "border-rose-400/40 text-rose-300"}`}>
          {msg.text}
        </div>
      )}

      <form onSubmit={startVerify} className="card space-y-3 p-5">
        <label className="label">Verify a game</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input className="input" required placeholder="roblox.com/games/…" value={gameUrl} onChange={(e) => setGameUrl(e.target.value)} />
          <button className="btn-primary shrink-0" disabled={busy}>
            Get code
          </button>
        </div>
        <p className="text-xs text-zinc-500">You&apos;ll sign a free message with your wallet. No transaction, no fee.</p>
      </form>

      {pending.map((p) => (
        <div key={p.id} className="card space-y-3 p-5">
          <div className="font-bold">{p.gameName}</div>
          <p className="text-sm text-zinc-400">Add this code anywhere in the game&apos;s description on Roblox, save, then click Check.</p>
          <div className="flex items-center gap-2 rounded-xl border border-lime-400/40 bg-ink-800 px-4 py-3 font-mono text-lg text-lime-400">
            {p.code}
            <span className="ml-auto">
              <CopyButton text={p.code} />
            </span>
          </div>
          <button className="btn-ghost" onClick={() => check(p.id)} disabled={busy}>
            Check description
          </button>
        </div>
      ))}

      {games.length > 0 && <h2 className="pt-2 text-lg font-bold">Your verified games</h2>}
      {games.map((g) => (
        <div key={g.universeId} className="card p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold">{g.gameName}</span>
            <span className="badge-official">✓ Verified</span>
            {g.coin ? (
              <Link href={`/coin/${g.coin.mint}`} className="ml-auto text-sm text-lime-400 hover:underline">
                ${g.coin.symbol} →
              </Link>
            ) : (
              <span className="ml-auto text-xs text-zinc-500">No coin yet</span>
            )}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            {(["accrued", "paid", "pending", "available"] as const).map((k) => (
              <div key={k} className="rounded-lg bg-ink-800 px-3 py-2">
                <div className="text-[11px] capitalize text-zinc-500">{k === "accrued" ? "Earned" : k}</div>
                <div className={`font-semibold ${k === "available" ? "text-lime-400" : ""}`}>{g.balance[k].toFixed(4)} SOL</div>
              </div>
            ))}
          </div>
          <button className="btn-primary mt-4" disabled={busy || g.balance.available < 0.001} onClick={() => claim(g.universeId)}>
            Claim {g.balance.available.toFixed(4)} SOL
          </button>
          {g.claims.length > 0 && (
            <ul className="mt-4 space-y-1 text-xs text-zinc-400">
              {g.claims.map((c) => (
                <li key={c.id} className="flex justify-between">
                  <span>
                    {new Date(c.createdAt).toLocaleDateString()} · {c.amountSol.toFixed(4)} SOL
                  </span>
                  <span>
                    {c.status === "paid" && c.payoutTx ? (
                      <a className="text-lime-400 hover:underline" href={`https://solscan.io/tx/${c.payoutTx}`} target="_blank" rel="noreferrer">
                        paid ↗
                      </a>
                    ) : (
                      c.status
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}
