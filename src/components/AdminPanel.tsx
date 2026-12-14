"use client";

import { useCallback, useEffect, useState } from "react";
import { shortAddr } from "@/lib/format";

type Claim = { id: string; universeId: string; wallet: string; amountSol: number; status: string; payoutTx: string | null; createdAt: string };

/**
 * Minimal admin: record creator fees per coin and settle developer claims.
 * The token is kept in sessionStorage only.
 */
export default function AdminPanel() {
  const [token, setToken] = useState("");
  const [claims, setClaims] = useState<Claim[]>([]);
  const [mint, setMint] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setToken(sessionStorage.getItem("bullpad:admin") || "");
  }, []);

  const call = useCallback(
    async (path: string, init?: RequestInit) => {
      const res = await fetch(path, {
        ...init,
        headers: { "content-type": "application/json", authorization: `Bearer ${token}`, ...(init?.headers || {}) },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    },
    [token],
  );

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const data = await call("/api/admin/claims");
      setClaims(data.claims);
      sessionStorage.setItem("bullpad:admin", token);
      setMsg("");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    }
  }, [call, token]);

  async function addAccrual(e: React.FormEvent) {
    e.preventDefault();
    try {
      await call("/api/admin/accruals", { method: "POST", body: JSON.stringify({ mint, totalSol: Number(amount), note }) });
      setMsg(`Recorded ${amount} SOL for ${shortAddr(mint)}`);
      setMint("");
      setAmount("");
      setNote("");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    }
  }

  async function settle(id: string, status: "paid" | "rejected") {
    const payoutTx = status === "paid" ? prompt("Payout transaction signature") || "" : undefined;
    if (status === "paid" && !payoutTx) return;
    try {
      await call("/api/admin/claims", { method: "PATCH", body: JSON.stringify({ id, status, payoutTx }) });
      await load();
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
      {msg && <p className="text-sm text-zinc-300">{msg}</p>}

      <form onSubmit={addAccrual} className="card space-y-3 p-5">
        <div className="font-bold">Record creator fees received</div>
        <p className="text-xs text-zinc-500">
          After claiming creator fees on Pump.fun, attribute them to each coin. The developer share is calculated automatically.
        </p>
        <input className="input" placeholder="Coin mint" value={mint} onChange={(e) => setMint(e.target.value)} required />
        <div className="flex gap-2">
          <input className="input" type="number" step="any" min="0" placeholder="Total SOL" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          <input className="input" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <button className="btn-primary">Record</button>
      </form>

      <div className="card overflow-x-auto p-5">
        <div className="mb-3 font-bold">Developer claims</div>
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-zinc-500">
            <tr>
              <th className="pb-2">Date</th>
              <th>Game</th>
              <th>Wallet</th>
              <th>SOL</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {claims.map((c) => (
              <tr key={c.id} className="border-t border-ink-700">
                <td className="py-2">{new Date(c.createdAt).toLocaleDateString()}</td>
                <td>{c.universeId}</td>
                <td className="font-mono">{shortAddr(c.wallet)}</td>
                <td>{c.amountSol.toFixed(4)}</td>
                <td>{c.status}</td>
                <td className="space-x-2 text-right">
                  {c.status === "pending" && (
                    <>
                      <button className="text-lime-400 hover:underline" onClick={() => settle(c.id, "paid")}>
                        Mark paid
                      </button>
                      <button className="text-rose-400 hover:underline" onClick={() => settle(c.id, "rejected")}>
                        Reject
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {claims.length === 0 && <p className="text-sm text-zinc-500">No claims.</p>}
      </div>
    </div>
  );
}
