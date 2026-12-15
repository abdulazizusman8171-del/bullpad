/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction, VersionedTransaction } from "@solana/web3.js";
import { LAUNCH_FEE_SOL } from "@/lib/config";

const PAID_KEY = "bullpad:unused-payment";
type Step = "idle" | "paying" | "uploading" | "signing" | "confirming";

const stepLabel: Record<Step, string> = {
  idle: "",
  paying: "1/3 · Confirm the launch fee in your wallet…",
  uploading: "2/3 · Uploading image and preparing your coin…",
  signing: "3/3 · Approve the launch in your wallet…",
  confirming: "Launching on Pump.fun…",
};

function b64ToBytes(b64: string) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function postWithRetry(url: string, init: () => RequestInit, retryIf: (status: number, error: string) => boolean) {
  for (let i = 0; ; i++) {
    const res = await fetch(url, init());
    const data = await res.json();
    if (res.ok) return data;
    if (i < 5 && retryIf(res.status, String(data.error))) {
      await new Promise((r) => setTimeout(r, 2500));
      continue;
    }
    throw Object.assign(new Error(data.error || "Request failed"), { status: res.status });
  }
}

export default function LaunchForm() {
  const router = useRouter();
  const { connection } = useConnection();
  const { publicKey, sendTransaction, signTransaction } = useWallet();
  const { setVisible } = useWalletModal();

  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [twitter, setTwitter] = useState("");
  const [telegram, setTelegram] = useState("");
  const [devBuy, setDevBuy] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!image) return setPreview(null);
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  async function payLaunchFee(): Promise<string> {
    const me = publicKey!.toBase58();
    const saved = localStorage.getItem(PAID_KEY);
    if (saved) {
      const { sig, payer } = JSON.parse(saved);
      if (payer === me) return sig; // reuse an unused payment from a failed attempt
    }
    const res = await fetch("/api/launch/config");
    const cfg = await res.json();
    if (!res.ok) throw new Error(cfg.error);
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
    localStorage.setItem(PAID_KEY, JSON.stringify({ sig, payer: me }));
    return sig;
  }

  async function onLaunch(e: React.FormEvent) {
    e.preventDefault();
    if (!publicKey) return setVisible(true);
    if (!signTransaction) return setError("Your wallet can't sign transactions");
    if (!image) return setError("Add an image for your coin");
    setError("");

    try {
      setStep("paying");
      const paymentSig = await payLaunchFee();

      setStep("uploading");
      const mint = Keypair.generate();
      const makeForm = () => {
        const form = new FormData();
        form.set("name", name);
        form.set("symbol", symbol);
        form.set("description", description);
        form.set("website", website);
        form.set("twitter", twitter);
        form.set("telegram", telegram);
        form.set("devBuySol", devBuy || "0");
        form.set("creator", publicKey.toBase58());
        form.set("mint", mint.publicKey.toBase58());
        form.set("paymentSig", paymentSig);
        form.set("image", image);
        return { method: "POST", body: form };
      };
      const prepared = await postWithRetry("/api/launch/prepare", makeForm, (s, err) => s === 402 && err.includes("not found yet"));

      setStep("signing");
      const tx = VersionedTransaction.deserialize(b64ToBytes(prepared.tx));
      tx.sign([mint]);
      const signed = await signTransaction(tx);

      setStep("confirming");
      const signature = await connection.sendRawTransaction(signed.serialize(), { maxRetries: 3 });
      const latest = await connection.getLatestBlockhash("confirmed");
      const conf = await connection.confirmTransaction({ signature, ...latest }, "confirmed");
      if (conf.value.err) throw new Error("Launch transaction failed on-chain. Your fee is saved — try again.");

      await postWithRetry(
        "/api/launch/register",
        () => ({
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ paymentSig, mint: mint.publicKey.toBase58(), signature }),
        }),
        (_s, err) => err.includes("not found yet"),
      );
      localStorage.removeItem(PAID_KEY);
      router.push(`/coin/${mint.publicKey.toBase58()}`);
    } catch (err: any) {
      if (err?.status === 409) localStorage.removeItem(PAID_KEY);
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStep("idle");
    }
  }

  const busy = step !== "idle";

  return (
    <form onSubmit={onLaunch} className="card space-y-5 p-5">
      <div className="flex items-center gap-4">
        <label className="grid h-24 w-24 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-2xl border border-dashed border-ink-600 bg-ink-800 text-center text-xs text-zinc-500 hover:border-lime-400">
          {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <span>+ Image</span>}
          <input
            type="file"
            className="hidden"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={(e) => setImage(e.target.files?.[0] || null)}
          />
        </label>
        <div className="text-xs text-zinc-500">
          Square image works best.
          <br />
          PNG, JPG, WEBP or GIF · max 4 MB
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
        <div>
          <label className="label">Name</label>
          <input className="input" maxLength={32} required value={name} onChange={(e) => setName(e.target.value)} placeholder="Bull Market" />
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
            placeholder="BULL"
          />
        </div>
      </div>

      <div>
        <label className="label">Description</label>
        <textarea className="input min-h-[90px]" maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What's the story?" />
      </div>

      <button type="button" className="text-sm text-lime-400 hover:underline" onClick={() => setShowMore((v) => !v)}>
        {showMore ? "− Hide" : "+ Add"} socials & first buy
      </button>
      {showMore && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Website</label>
              <input className="input" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://…" />
            </div>
            <div>
              <label className="label">X</label>
              <input className="input" type="url" value={twitter} onChange={(e) => setTwitter(e.target.value)} placeholder="https://x.com/…" />
            </div>
            <div>
              <label className="label">Telegram</label>
              <input className="input" type="url" value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="https://t.me/…" />
            </div>
          </div>
          <div className="sm:w-1/2">
            <label className="label">First buy (SOL, optional)</label>
            <input className="input" type="number" min="0" step="0.01" value={devBuy} onChange={(e) => setDevBuy(e.target.value)} placeholder="0" />
            <p className="mt-1 text-xs text-zinc-500">Buy your own coin in the same transaction, before anyone else.</p>
          </div>
        </div>
      )}

      <label className="flex items-start gap-2 text-xs text-zinc-400">
        <input type="checkbox" className="mt-0.5" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} required />
        I own the rights to this name and image, and I understand memecoins are high risk.
      </label>

      {error && <p className="text-sm text-rose-400">{error}</p>}
      {busy && <p className="text-sm text-lime-400">{stepLabel[step]}</p>}

      <button className="btn-primary w-full !py-3 !text-base" disabled={busy || (!!publicKey && !accepted)}>
        {!publicKey ? "Connect wallet" : busy ? "Working…" : `Launch for ${LAUNCH_FEE_SOL} SOL`}
      </button>
      <p className="text-center text-xs text-zinc-500">Plus Solana network fees and any first buy. Pump.fun charges nothing to create.</p>
    </form>
  );
}
