/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { LAUNCH_FEE_SOL, DEV_SHARE_BPS } from "@/lib/config";
import { compact, suggestTicker } from "@/lib/format";

type Game = {
  universeId: string;
  name: string;
  creatorName: string;
  playing: number;
  visits: number;
  iconUrl: string | null;
  url: string;
};
type Lookup = { game: Game; existingCoin: { mint: string; symbol: string } | null; verified: boolean };

const PAID_KEY = "bullpad:unused-payment";

export default function LaunchForm() {
  const params = useSearchParams();
  const router = useRouter();
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const { setVisible } = useWalletModal();

  const [gameUrl, setGameUrl] = useState(params.get("game") || "");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [lookupError, setLookupError] = useState("");
  const [loadingGame, setLoadingGame] = useState(false);

  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [description, setDescription] = useState("");
  const [twitter, setTwitter] = useState("");
  const [telegram, setTelegram] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);

  const [step, setStep] = useState<"idle" | "paying" | "launching">("idle");
  const [error, setError] = useState("");

  const findGame = useCallback(async (url: string) => {
    if (!url.trim()) return;
    setLoadingGame(true);
    setLookupError("");
    setLookup(null);
    try {
      const res = await fetch(`/api/roblox/game?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setLookup(data);
      setName(data.game.name.slice(0, 32));
      setSymbol(suggestTicker(data.game.name));
    } catch (e) {
      setLookupError(e instanceof Error ? e.message : "Could not find that game");
    } finally {
      setLoadingGame(false);
    }
  }, []);

  useEffect(() => {
    if (params.get("game")) findGame(params.get("game")!);
  }, [params, findGame]);

  useEffect(() => {
    if (!image) return setPreview(null);
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  async function payLaunchFee(): Promise<string> {
    // Reuse a payment from a launch that failed after paying.
    const saved = localStorage.getItem(PAID_KEY);
    if (saved) {
      const { sig, payer } = JSON.parse(saved);
      if (payer === publicKey!.toBase58()) return sig;
    }
    const cfg = await fetch("/api/launch/config").then((r) => r.json());
    if (cfg.error) throw new Error(cfg.error);
    const tx = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: publicKey!,
        toPubkey: new PublicKey(cfg.platformWallet),
        lamports: Math.round(cfg.launchFeeSol * LAMPORTS_PER_SOL),
      }),
    );
    const latest = await connection.getLatestBlockhash("confirmed");
    tx.recentBlockhash = latest.blockhash;
    tx.feePayer = publicKey!;
    const sig = await sendTransaction(tx, connection);
    await connection.confirmTransaction({ signature: sig, ...latest }, "confirmed");
    localStorage.setItem(PAID_KEY, JSON.stringify({ sig, payer: publicKey!.toBase58() }));
    return sig;
  }

  async function onLaunch(e: React.FormEvent) {
    e.preventDefault();
    if (!publicKey) return setVisible(true);
    if (!lookup) return;
    setError("");
    try {
      setStep("paying");
      const paymentSig = await payLaunchFee();

      setStep("launching");
      const form = new FormData();
      form.set("gameUrl", lookup.game.url);
      form.set("name", name);
      form.set("symbol", symbol);
      form.set("description", description);
      form.set("twitter", twitter);
      form.set("telegram", telegram);
      form.set("payer", publicKey.toBase58());
      form.set("paymentSig", paymentSig);
      if (image) form.set("image", image);

      // The server may need a few seconds to see the payment; retry briefly.
      let res: Response | null = null;
      let data: any = null;
      for (let i = 0; i < 4; i++) {
        res = await fetch("/api/launch", { method: "POST", body: form });
        data = await res.json();
        if (res.status !== 402 || !String(data.error).includes("not found yet")) break;
        await new Promise((r) => setTimeout(r, 2500));
      }
      if (!res!.ok) {
        // Payment is kept so the next attempt doesn't charge again (unless it was used).
        if (res!.status === 409 && String(data.error).includes("already used")) localStorage.removeItem(PAID_KEY);
        throw new Error(data.error || "Launch failed");
      }
      localStorage.removeItem(PAID_KEY);
      router.push(`/coin/${data.mint}?launched=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStep("idle");
    }
  }

  const g = lookup?.game;
  const busy = step !== "idle";

  return (
    <div className="space-y-4">
      <form
        className="card flex gap-2 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          findGame(gameUrl);
        }}
      >
        <input className="input" placeholder="roblox.com/games/…" value={gameUrl} onChange={(e) => setGameUrl(e.target.value)} />
        <button className="btn-ghost shrink-0" disabled={loadingGame}>
          {loadingGame ? "Loading…" : "Find game"}
        </button>
      </form>
      {lookupError && <p className="text-sm text-rose-400">{lookupError}</p>}

      {g && (
        <div className="card flex items-center gap-4 p-4">
          {g.iconUrl && <img src={g.iconUrl} alt="" className="h-16 w-16 rounded-xl" />}
          <div className="min-w-0 flex-1">
            <div className="truncate font-bold">{g.name}</div>
            <div className="text-xs text-zinc-400">
              by {g.creatorName} · {compact(g.playing)} playing · {compact(g.visits)} visits
            </div>
          </div>
          {lookup?.verified && <span className="badge-official">✓ Dev verified</span>}
        </div>
      )}

      {lookup?.existingCoin ? (
        <div className="card p-5 text-sm">
          This game already has a coin.{" "}
          <Link className="font-semibold text-lime-400 hover:underline" href={`/coin/${lookup.existingCoin.mint}`}>
            View ${lookup.existingCoin.symbol} →
          </Link>
        </div>
      ) : (
        g && (
          <form onSubmit={onLaunch} className="card space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
              <div>
                <label className="label">Coin name</label>
                <input className="input" maxLength={32} required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label className="label">Ticker</label>
                <input
                  className="input font-mono uppercase"
                  maxLength={10}
                  required
                  pattern="[A-Za-z0-9]{2,10}"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase())}
                />
              </div>
            </div>
            <div>
              <label className="label">Description (optional)</label>
              <textarea
                className="input min-h-[80px]"
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={`Fan coin for ${g.name}`}
              />
            </div>
            <div>
              <label className="label">Image</label>
              <div className="flex items-center gap-3">
                <img src={preview || g.iconUrl || ""} alt="" className="h-16 w-16 rounded-xl bg-ink-800 object-cover" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(e) => setImage(e.target.files?.[0] || null)}
                  className="text-sm text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-ink-700 file:px-3 file:py-2 file:text-zinc-100"
                />
              </div>
              <p className="mt-1 text-xs text-zinc-500">Leave empty to use the game icon. Max 2 MB.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">X link (optional)</label>
                <input className="input" type="url" value={twitter} onChange={(e) => setTwitter(e.target.value)} placeholder="https://x.com/…" />
              </div>
              <div>
                <label className="label">Telegram (optional)</label>
                <input className="input" type="url" value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="https://t.me/…" />
              </div>
            </div>

            <div className="rounded-xl border border-ink-700 bg-ink-800/60 p-3 text-xs text-zinc-400">
              {lookup?.verified ? (
                <>This game&apos;s developer is verified — the coin launches as <b className="text-lime-400">Official</b>.</>
              ) : (
                <>
                  This launches as a <b className="text-sky-400">Fan coin</b>. {DEV_SHARE_BPS / 100}% of creator fees are
                  held for the developer until they verify on BullPad.
                </>
              )}
            </div>

            <label className="flex items-start gap-2 text-xs text-zinc-400">
              <input type="checkbox" className="mt-0.5" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} required />
              I understand this is a fan coin, not affiliated with Roblox or the developer unless marked Official, and that
              memecoins are high risk.
            </label>

            {error && <p className="text-sm text-rose-400">{error}</p>}

            <button className="btn-primary w-full !py-3 !text-base" disabled={busy || !accepted}>
              {!publicKey
                ? "Connect wallet"
                : step === "paying"
                  ? "Confirm in your wallet…"
                  : step === "launching"
                    ? "Launching on Pump.fun…"
                    : `Launch for ${LAUNCH_FEE_SOL} SOL`}
            </button>
          </form>
        )
      )}
    </div>
  );
}
