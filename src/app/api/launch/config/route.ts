import { ok, fail } from "@/lib/api";
import { platformKeypair } from "@/lib/solana";
import { LAUNCH_FEE_SOL } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Where and how much the browser should pay before a launch. */
export async function GET() {
  try {
    return ok({ platformWallet: platformKeypair().publicKey.toBase58(), launchFeeSol: LAUNCH_FEE_SOL });
  } catch {
    return fail("Launching is not configured on this server", 503);
  }
}
