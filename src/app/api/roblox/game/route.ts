import { db } from "@/lib/db";
import { fail, ok, clientIp, rateLimit } from "@/lib/api";
import { getGameFromInput } from "@/lib/roblox";
import { isVerified } from "@/lib/fees";

export const dynamic = "force-dynamic";

/** GET /api/roblox/game?url=... → game info + whether a coin already exists. */
export async function GET(req: Request) {
  if (!rateLimit(`game:${clientIp(req)}`, 60, 60_000)) return fail("Too many requests", 429);
  const url = new URL(req.url).searchParams.get("url") || "";
  try {
    const game = await getGameFromInput(url);
    const [coin, verified] = await Promise.all([
      db.coin.findUnique({ where: { universeId: game.universeId }, select: { mint: true, symbol: true } }),
      isVerified(game.universeId),
    ]);
    return ok({ game, existingCoin: coin, verified: Boolean(verified) });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not load game", 404);
  }
}
