import "server-only";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  VersionedTransaction,
} from "@solana/web3.js";
import bs58 from "bs58";
import nacl from "tweetnacl";
import { serverConfig } from "./server-config";

let _conn: Connection | null = null;
export function connection() {
  if (!_conn) _conn = new Connection(serverConfig.rpc(), "confirmed");
  return _conn;
}

let _platform: Keypair | null = null;
export function platformKeypair() {
  if (!_platform) _platform = Keypair.fromSecretKey(bs58.decode(serverConfig.platformSecretKey()));
  return _platform;
}

export function isValidPubkey(s: string) {
  try {
    new PublicKey(s);
    return true;
  } catch {
    return false;
  }
}

/** Verifies an ed25519 signature produced by a wallet's signMessage. */
export function verifyWalletSignature(message: string, signatureB58: string, wallet: string) {
  try {
    return nacl.sign.detached.verify(
      new TextEncoder().encode(message),
      bs58.decode(signatureB58),
      new PublicKey(wallet).toBytes(),
    );
  } catch {
    return false;
  }
}

/**
 * Confirms that `signature` is a successful transaction in which `payer`
 * sent at least `minLamports` to the platform wallet in the last `maxAgeSec`.
 */
export async function verifyLaunchPayment(signature: string, payer: string, minLamports: number, maxAgeSec = 900) {
  const tx = await connection().getParsedTransaction(signature, {
    commitment: "confirmed",
    maxSupportedTransactionVersion: 0,
  });
  if (!tx) throw new Error("Payment not found yet. Wait a few seconds and try again.");
  if (tx.meta?.err) throw new Error("Payment transaction failed on-chain");
  if (!tx.blockTime || Date.now() / 1000 - tx.blockTime > maxAgeSec) throw new Error("Payment is too old");

  const platform = platformKeypair().publicKey.toBase58();
  let paid = 0;
  for (const ix of tx.transaction.message.instructions) {
    if ("parsed" in ix && ix.programId.equals(SystemProgram.programId) && ix.parsed?.type === "transfer") {
      const info = ix.parsed.info as { source: string; destination: string; lamports: number };
      if (info.source === payer && info.destination === platform) paid += info.lamports;
    }
  }
  if (paid < minLamports) throw new Error("Payment amount or recipient is wrong");
  return paid;
}

/**
 * Creates a Pump.fun coin through PumpPortal's Local Transaction API.
 * The platform wallet is the creator, so Pump.fun creator fees accrue to it.
 */
export async function createPumpCoin(params: { name: string; symbol: string; uri: string }) {
  const platform = platformKeypair();
  const mint = Keypair.generate();

  const res = await fetch("https://pumpportal.fun/api/trade-local", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      publicKey: platform.publicKey.toBase58(),
      action: "create",
      tokenMetadata: { name: params.name, symbol: params.symbol, uri: params.uri },
      mint: mint.publicKey.toBase58(),
      denominatedInSol: "true",
      amount: serverConfig.devBuySol(),
      slippage: 10,
      priorityFee: serverConfig.priorityFeeSol(),
      pool: "pump",
    }),
  });
  if (res.status !== 200) {
    const text = await res.text().catch(() => "");
    throw new Error(`PumpPortal error ${res.status}: ${text.slice(0, 200)}`);
  }

  const tx = VersionedTransaction.deserialize(new Uint8Array(await res.arrayBuffer()));
  tx.sign([mint, platform]);

  const conn = connection();
  const sig = await conn.sendTransaction(tx, { maxRetries: 3 });
  const latest = await conn.getLatestBlockhash("confirmed");
  const conf = await conn.confirmTransaction({ signature: sig, ...latest }, "confirmed");
  if (conf.value.err) throw new Error("Create transaction failed on-chain");

  return { mint: mint.publicKey.toBase58(), signature: sig };
}

export const solToLamports = (sol: number) => Math.round(sol * LAMPORTS_PER_SOL);
