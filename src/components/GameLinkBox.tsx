"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** The big "paste a Roblox link" box on the home page. */
export default function GameLinkBox() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (url.trim()) router.push(`/launch?game=${encodeURIComponent(url.trim())}`);
      }}
      className="flex w-full flex-col gap-2 sm:flex-row"
    >
      <input
        className="input !py-3.5 !text-base"
        placeholder="Paste a Roblox game link — roblox.com/games/…"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        inputMode="url"
      />
      <button className="btn-primary shrink-0 whitespace-nowrap !px-6 !py-3.5 !text-base" type="submit">
        Launch coin →
      </button>
    </form>
  );
}
