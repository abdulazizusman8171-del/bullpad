// Public config (safe for the browser). Server-only secrets live in src/lib/server-config.ts.
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "BullPad";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://bullpad.memes";
export const X_URL = process.env.NEXT_PUBLIC_X_URL || "";
export const PUBLIC_RPC =
  process.env.NEXT_PUBLIC_SOLANA_RPC || "https://api.mainnet-beta.solana.com";
export const LAUNCH_FEE_SOL = Number(process.env.NEXT_PUBLIC_LAUNCH_FEE_SOL || "0.03");
export const DEV_SHARE_BPS = Number(process.env.NEXT_PUBLIC_DEV_SHARE_BPS || "8000");
export const DEV_SHARE = DEV_SHARE_BPS / 10_000;

/** Message a wallet signs to prove ownership. Shared by client and server so they always match. */
export function walletProofMessage(action: string, subject: string, wallet: string, ts: number) {
  return `${SITE_NAME}\nAction: ${action}\nSubject: ${subject}\nWallet: ${wallet}\nTimestamp: ${ts}`;
}
