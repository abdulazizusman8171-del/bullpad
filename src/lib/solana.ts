import "server-only";
import { Connection, LAMPORTS_PER_SOL, PublicKey, SystemProgram } from "@solana/web3.js";
import { serverConfig } from "./server-config";
import { PLATFORM_WALLET } from "./config";

let _conn: Connection | null = null;
export function connection() {
  if (!_conn) _conn = new Connection(serverConfig.rpc(), "confirmed");
  return _conn;
}

export function isValidPubkey(s: string) {
  try {
    new PublicKey(s);
    return true;
  } catch {
    return false;
  }
}

export const solToLamports = (sol: number) => Math.round(sol * LAMPORTS_PER_SOL);

/**
 * Confirms that `signature` is a successful transaction in which `payer`
 * sent at least `minLamports` to the platform wallet in the last `maxAgeSec`.
 */
export async function verifyLaunchPayment(signature: string, payer: string, minLamports: number, maxAgeSec = 900) {
  if (!PLATFORM_WALLET) throw new Error("Launching is not configured on this server");
  const tx = await connection().getParsedTransaction(signature, {
    commitment: "confirmed",
    maxSupportedTransactionVersion: 0,
  });
  if (!tx) throw new Error("Payment not found yet. Wait a few seconds and try again.");
  if (tx.meta?.err) throw new Error("Payment transaction failed on-chain");
  if (!tx.blockTime || Date.now() / 1000 - tx.blockTime > maxAgeSec) throw new Error("Payment is too old");

  let paid = 0;
  for (const ix of tx.transaction.message.instructions) {
    if ("parsed" in ix && ix.programId.equals(SystemProgram.programId) && ix.parsed?.type === "transfer") {
      const info = ix.parsed.info as { source: string; destination: string; lamports: number };
      if (info.source === payer && info.destination === PLATFORM_WALLET) paid += info.lamports;
    }
  }
  if (paid < minLamports) throw new Error("Payment amount or recipient is wrong");
  return paid;
}

/**
 * Asks PumpPortal (Local Transaction API) for an unsigned create transaction
 * where `creator` is the coin's creator and fee payer. Returns it base64-encoded;
 * the browser signs it with the mint keypair and the creator's wallet.
 */
export async function buildCreateTx(params: { creator: string; mint: string; name: string; symbol: string; uri: string; devBuySol: number }) {
  const res = await fetch("https://pumpportal.fun/api/trade-local", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      publicKey: params.creator,
      action: "create",
      tokenMetadata: { name: params.name, symbol: params.symbol, uri: params.uri },
      mint: params.mint,
      denominatedInSol: "true",
      amount: params.devBuySol,
      slippage: 10,
      priorityFee: serverConfig.priorityFeeSol(),
      pool: "pump",
    }),
  });
  if (res.status !== 200) {
    const text = await res.text().catch(() => "");
    throw new Error(`PumpPortal error ${res.status}: ${text.slice(0, 200)}`);
  }
  return Buffer.from(await res.arrayBuffer()).toString("base64");
}

/**
 * Confirms the create transaction succeeded, was signed by the creator, and
 * touched the mint account.
 */
export async function verifyCreateTx(signature: string, creator: string, mint: string) {
  const tx = await connection().getParsedTransaction(signature, {
    commitment: "confirmed",
    maxSupportedTransactionVersion: 0,
  });
  if (!tx) throw new Error("Launch transaction not found yet. Wait a few seconds and try again.");
  if (tx.meta?.err) throw new Error("Launch transaction failed on-chain");
  const keys = tx.transaction.message.accountKeys;
  const signedByCreator = keys.some((k) => k.signer && k.pubkey.toBase58() === creator);
  const hasMint = keys.some((k) => k.signer && k.pubkey.toBase58() === mint);
  if (!signedByCreator || !hasMint) throw new Error("Transaction does not match this launch");
}
