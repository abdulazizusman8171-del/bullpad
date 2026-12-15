import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import Providers from "@/components/Providers";
import Header from "@/components/Header";
import { SITE_NAME, SITE_URL } from "@/lib/config";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — launch a memecoin in seconds`, template: `%s · ${SITE_NAME}` },
  description: "Launch a Solana memecoin on Pump.fun from your own wallet. You keep the creator fees.",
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
              {SITE_NAME} is a launch tool. Coins are created and owned by the people who launch them. Memecoins are
              extremely risky — only use money you can afford to lose. Nothing here is financial advice.{" "}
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
