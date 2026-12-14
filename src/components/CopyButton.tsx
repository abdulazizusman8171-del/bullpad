"use client";

import { useState } from "react";

export default function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="shrink-0 rounded-md border border-ink-600 px-2 py-0.5 text-[11px] text-zinc-300 hover:border-lime-400"
    >
      {done ? "Copied" : label}
    </button>
  );
}
