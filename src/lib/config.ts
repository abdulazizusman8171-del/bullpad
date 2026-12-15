// Public config (safe for the browser). Server-only secrets live in src/lib/server-config.ts.
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "BullPad";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://bullpad.memes";
export const X_URL = process.env.NEXT_PUBLIC_X_URL || "";
export const PUBLIC_RPC =
  process.env.NEXT_PUBLIC_SOLANA_RPC || "https://api.mainnet-beta.solana.com";
/** Wallet that receives launch fees. Public address only — no secret key on the server. */
export const PLATFORM_WALLET = process.env.NEXT_PUBLIC_PLATFORM_WALLET || "";
export const LAUNCH_FEE_SOL = Number(process.env.NEXT_PUBLIC_LAUNCH_FEE_SOL || "0.02");
