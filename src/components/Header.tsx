import Link from "next/link";
import { SITE_NAME, X_URL } from "@/lib/config";
import { WalletButton } from "./WalletButton";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-display text-lg font-black tracking-tight">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-lime-400 text-ink-950">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
          <path d="M3 5c2 0 3 1.5 3.5 3H9a3 3 0 0 1 6 0h2.5C18 6.5 19 5 21 5c0 3-1.5 5-3.5 5.5V14a5.5 5.5 0 0 1-11 0v-3.5C4.5 10 3 8 3 5Zm6.5 9.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm5 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
        </svg>
      </span>
      {SITE_NAME}
    </Link>
  );
}

const nav = [
  { href: "/", label: "Discover" },
  { href: "/coins", label: "Coins" },
  { href: "/launch", label: "Launch" },
  { href: "/developers", label: "Developers" },
];

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink-800 bg-ink-950/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-ink-800 hover:text-zinc-100">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {X_URL && (
            <a href={X_URL} target="_blank" rel="noreferrer" className="btn-ghost hidden !px-3 sm:inline-flex" aria-label="X">
              𝕏
            </a>
          )}
          <WalletButton />
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-t border-ink-800 px-2 py-1 md:hidden">
        {nav.map((n) => (
          <Link key={n.href} href={n.href} className="shrink-0 rounded-lg px-3 py-1.5 text-sm text-zinc-400">
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
