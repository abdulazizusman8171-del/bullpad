import { ok, fail } from "@/lib/api";
import { PLATFORM_WALLET, LAUNCH_FEE_SOL } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Where and how much the browser should pay before a launch. */
export async function GET() {
  if (!PLATFORM_WALLET || !process.env.PINATA_JWT) return fail("Launching is not configured on this server yet", 503);
  return ok({ platformWallet: PLATFORM_WALLET, launchFeeSol: LAUNCH_FEE_SOL });
}
