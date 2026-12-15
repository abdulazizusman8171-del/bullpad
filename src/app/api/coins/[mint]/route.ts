import { ok, fail } from "@/lib/api";
import { getCoin } from "@/lib/coins";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { mint: string } }) {
  const coin = await getCoin(params.mint);
  if (!coin) return fail("Coin not found", 404);
  return ok({ coin });
}
