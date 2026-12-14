import { Suspense } from "react";
import LaunchForm from "@/components/LaunchForm";

export const metadata = { title: "Launch a coin" };

export default function LaunchPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-black">Launch a coin</h1>
      <p className="mt-1 text-sm text-zinc-400">One coin per Roblox game. Launched on Pump.fun.</p>
      <div className="mt-6">
        <Suspense>
          <LaunchForm />
        </Suspense>
      </div>
    </div>
  );
}
