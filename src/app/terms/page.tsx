import { SITE_NAME, LAUNCH_FEE_SOL } from "@/lib/config";

export const metadata = { title: "Terms & risks" };

export default function Terms() {
  return (
    <article className="mx-auto max-w-2xl space-y-4 text-sm leading-relaxed text-zinc-300">
      <h1 className="text-3xl font-black text-zinc-100">Terms &amp; risks</h1>
      <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-amber-200">
        This is a template. Have a lawyer review it before launch.
      </p>
      <h2 className="pt-2 text-lg font-bold text-zinc-100">What {SITE_NAME} is</h2>
      <p>
        {SITE_NAME} is a tool for creating coins on Pump.fun. Each coin is created by, signed by and owned by the wallet
        that launches it. {SITE_NAME} never holds your keys or your coins and cannot change a coin after launch.
      </p>
      <h2 className="pt-2 text-lg font-bold text-zinc-100">Fees</h2>
      <p>
        Launching costs {LAUNCH_FEE_SOL} SOL, paid to {SITE_NAME}, plus Solana network fees. Trading fees are set by
        Pump.fun; the creator fee share goes to the launching wallet.
      </p>
      <h2 className="pt-2 text-lg font-bold text-zinc-100">Your responsibility</h2>
      <p>
        By launching, you confirm you have the right to use the name, ticker and image, and that the coin is not a scam,
        impersonation or infringement. We may hide any coin from {SITE_NAME} at our discretion. Coins on the blockchain
        cannot be deleted.
      </p>
      <h2 className="pt-2 text-lg font-bold text-zinc-100">Risk</h2>
      <p>
        Memecoins are extremely volatile and most lose all their value. Nothing on {SITE_NAME} is financial advice. Only
        use money you can afford to lose.
      </p>
    </article>
  );
}
