import { SITE_NAME, DEV_SHARE_BPS, LAUNCH_FEE_SOL } from "@/lib/config";

export const metadata = { title: "Terms & risks" };

export default function Terms() {
  return (
    <article className="mx-auto max-w-2xl space-y-4 text-sm leading-relaxed text-zinc-300">
      <h1 className="text-3xl font-black text-zinc-100">Terms &amp; risks</h1>
      <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-amber-200">
        This is a template. Have a lawyer review it before launch.
      </p>
      <h2 className="pt-2 text-lg font-bold text-zinc-100">Not affiliated</h2>
      <p>
        {SITE_NAME} is not affiliated with, endorsed by, or sponsored by Roblox Corporation. Game names and images belong
        to their owners. Coins are fan coins unless marked Official, which means the game&apos;s developer has proven
        control of the game and approved a payout wallet.
      </p>
      <h2 className="pt-2 text-lg font-bold text-zinc-100">How fees work</h2>
      <p>
        Launching costs {LAUNCH_FEE_SOL} SOL. Coins are created on Pump.fun by the {SITE_NAME} platform wallet, so Pump.fun
        creator fees are paid to that wallet. {DEV_SHARE_BPS / 100}% of the creator fees attributed to a coin are reserved
        for the verified developer of its game and paid out on request. The rest funds the platform.
      </p>
      <h2 className="pt-2 text-lg font-bold text-zinc-100">Risk</h2>
      <p>
        Memecoins are extremely volatile and most lose all their value. Nothing on {SITE_NAME} is financial advice. Only use
        money you can afford to lose. Trading happens on Pump.fun and other third-party venues, not on {SITE_NAME}.
      </p>
      <h2 className="pt-2 text-lg font-bold text-zinc-100">Takedowns</h2>
      <p>
        Developers and rights holders can contact us to have a coin&apos;s page hidden from {SITE_NAME}. Coins on the
        blockchain cannot be deleted.
      </p>
    </article>
  );
}
