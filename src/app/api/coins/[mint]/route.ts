import { ok, fail } from "@/lib/api";
import { getCoin } from "@/lib/coins";
import { getGame } from "@/lib/roblox";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { mint: string } }) {
  const coin = await getCoin(params.mint);
  if (!coin) return fail("Coin not found", 404);
  const game = await getGame(coin.universeId).catch(() => null);
  return ok({ coin, game });
}
