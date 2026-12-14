import { z } from "zod";
import { db } from "@/lib/db";
import { fail, ok, clientIp, rateLimit } from "@/lib/api";
import { getGame } from "@/lib/roblox";

export const dynamic = "force-dynamic";

const schema = z.object({ id: z.string().min(5) });

/**
 * Step 2: we read the game's live description from Roblox. If the code is in it,
 * whoever controls the game approved this payout wallet. Older verifications for
 * the same game are replaced (e.g. the developer changed wallets).
 */
export async function POST(req: Request) {
  if (!rateLimit(`check:${clientIp(req)}`, 20, 60_000)) return fail("Too many requests", 429);
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return fail("Invalid input");

  const v = await db.verification.findUnique({ where: { id: parsed.data.id } });
  if (!v) return fail("Verification not found", 404);
  if (v.status === "verified") return ok({ verified: true });

  const game = await getGame(v.universeId, true).catch(() => null);
  if (!game) return fail("Could not reach Roblox, try again", 502);
  if (!game.description.includes(v.code)) {
    return ok({ verified: false, message: "Code not found in the game description yet. Save it on Roblox and try again in a minute." });
  }

  await db.$transaction([
    db.verification.updateMany({
      where: { universeId: v.universeId, status: "verified" },
      data: { status: "replaced" },
    }),
    db.verification.update({ where: { id: v.id }, data: { status: "verified", verifiedAt: new Date() } }),
  ]);
  return ok({ verified: true });
}
