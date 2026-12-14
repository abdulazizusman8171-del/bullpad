import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import Providers from "@/components/Providers";
import Header from "@/components/Header";
import { SITE_NAME, SITE_URL } from "@/lib/config";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — fan coins for Roblox games`, template: `%s · ${SITE_NAME}` },
  description: "Launch a Pump.fun coin for any Roblox game. Verified developers earn the creator fees.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <Providers>
          <Header />
          <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
          <footer className="mx-auto max-w-6xl px-4 pb-10 pt-6 text-xs leading-relaxed text-zinc-500">
            <div className="border-t border-ink-800 pt-6">
              {SITE_NAME} is not affiliated with or endorsed by Roblox Corporation or any game developer. Coins are
              fan coins unless marked <span className="badge-official">Official</span>. Memecoins are extremely risky —
              only use money you can afford to lose.{" "}
              <Link href="/terms" className="underline hover:text-zinc-300">
                Terms &amp; risks
              </Link>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
