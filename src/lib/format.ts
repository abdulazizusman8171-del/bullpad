export function compact(n: number | null | undefined, prefix = "") {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return prefix + new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function pct(n: number | null | undefined) {
  if (n === null || n === undefined) return "—";
  return `${n > 0 ? "+" : ""}${n.toFixed(1)}%`;
}

export function shortAddr(a: string) {
  return `${a.slice(0, 4)}…${a.slice(-4)}`;
}

export function timeAgo(iso: string) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  const units: [number, string][] = [
    [86400, "d"],
    [3600, "h"],
    [60, "m"],
  ];
  for (const [sec, u] of units) if (s >= sec) return `${Math.floor(s / sec)}${u} ago`;
  return `${s}s ago`;
}

/** Suggests a ticker from a game name: "Grow a Garden" → "GROW", "Adopt Me!" → "ADOPT". */
export function suggestTicker(name: string) {
  const words = name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  const first = (words[0] || "GAME").toUpperCase();
  if (first.length >= 3) return first.slice(0, 10);
  return words.map((w) => w[0]).join("").toUpperCase().slice(0, 10) || "GAME";
}
