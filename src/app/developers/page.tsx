import DeveloperPanel from "@/components/DeveloperPanel";
import { DEV_SHARE_BPS } from "@/lib/config";

export const metadata = { title: "Developers" };

export default function DevelopersPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-black">For game developers</h1>
      <p className="mt-2 text-zinc-400">
        Prove you control your Roblox game and you get {DEV_SHARE_BPS / 100}% of the creator fees from its coin. Your coin
        also gets the <span className="badge-official">✓ Official</span> badge.
      </p>
      <ol className="mt-4 grid gap-2 text-sm text-zinc-400 sm:grid-cols-3">
        <li className="card p-3"><b className="text-zinc-100">1.</b> Connect the wallet you want to be paid in.</li>
        <li className="card p-3"><b className="text-zinc-100">2.</b> Paste the code we give you into your game&apos;s description on Roblox.</li>
        <li className="card p-3"><b className="text-zinc-100">3.</b> Click check. After that you can remove the code and claim fees anytime.</li>
      </ol>
      <div className="mt-6">
        <DeveloperPanel />
      </div>
    </div>
  );
}
