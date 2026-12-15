/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useState } from "react";
import { shortAddr } from "@/lib/format";

type Row = { mint: string; name: string; symbol: string; creator: string; hidden: boolean; createdAt: string; imageUri: string };

/** Moderation: hide scam, spam or infringing coins from BullPad. Token kept in sessionStorage only. */
export default function AdminPanel() {
  const [token, setToken] = useState("");
  const [coins, setCoins] = useState<Row[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setToken(sessionStorage.getItem("bullpad:admin") || "");
  }, []);

  const call = useCallback(
    async (init?: RequestInit) => {
      const res = await fetch("/api/admin/coins", {
        ...init,
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    },
    [token],
  );

  const load = useCallback(async () => {
    try {
      const data = await call();
      setCoins(data.coins);
      sessionStorage.setItem("bullpad:admin", token);
      setMsg("");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    }
  }, [call, token]);

  async function toggle(mint: string, hidden: boolean) {
    try {
      await call({ method: "PATCH", body: JSON.stringify({ mint, hidden }) });
      setCoins((cs) => cs.map((c) => (c.mint === mint ? { ...c, hidden } : c)));
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <div className="mt-6 space-y-6">
      <div className="card flex gap-2 p-4">
        <input className="input" type="password" placeholder="Admin token" value={token} onChange={(e) => setToken(e.target.value)} />
        <button className="btn-primary" onClick={load}>
          Load
        </button>
      </div>
      {msg && <p className="text-sm text-rose-300">{msg}</p>}

      <div className="card overflow-x-auto p-5">
        <div className="mb-1 font-bold">Coins</div>
        <p className="mb-4 text-xs text-zinc-500">Hidden coins disappear from BullPad. They still exist on Solana and Pump.fun.</p>
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-zinc-500">
            <tr>
              <th className="pb-2">Coin</th>
              <th>Creator</th>
              <th>Launched</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {coins.map((c) => (
              <tr key={c.mint} className="border-t border-ink-700">
                <td className="py-2">
                  <div className="flex items-center gap-2">
                    <img src={c.imageUri} alt="" className="h-8 w-8 rounded-lg object-cover" />
                    <span className="font-semibold">{c.name}</span>
                    <span className="font-mono text-xs text-zinc-500">${c.symbol}</span>
                  </div>
                </td>
                <td className="font-mono text-xs">{shortAddr(c.creator)}</td>
                <td className="text-xs text-zinc-400">{new Date(c.createdAt).toLocaleDateString()}</td>
                <td>{c.hidden ? <span className="text-rose-400">Hidden</span> : <span className="text-lime-400">Live</span>}</td>
                <td className="text-right">
                  <button className={c.hidden ? "text-lime-400 hover:underline" : "text-rose-400 hover:underline"} onClick={() => toggle(c.mint, !c.hidden)}>
                    {c.hidden ? "Unhide" : "Hide"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {coins.length === 0 && <p className="text-sm text-zinc-500">Enter your token and click Load.</p>}
      </div>
    </div>
  );
}
