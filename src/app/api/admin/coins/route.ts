import { z } from "zod";
import { db } from "@/lib/db";
import { fail, ok, isAdmin } from "@/lib/api";

export const dynamic = "force-dynamic";

/** GET: latest coins including hidden ones (for moderation). */
export async function GET(req: Request) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const coins = await db.coin.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { mint: true, name: true, symbol: true, creator: true, hidden: true, createdAt: true, imageUri: true },
  });
  return ok({ coins });
}

const schema = z.object({ mint: z.string().min(30), hidden: z.boolean() });

/** PATCH: hide or unhide a coin on BullPad (it still exists on-chain). */
export async function PATCH(req: Request) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return fail("Invalid input");
  const coin = await db.coin.update({ where: { mint: parsed.data.mint }, data: { hidden: parsed.data.hidden } });
  return ok({ coin: { mint: coin.mint, hidden: coin.hidden } });
}
