import { z } from "zod";
import { db } from "@/lib/db";
import { fail, ok, isAdmin } from "@/lib/api";
import { DEV_SHARE } from "@/lib/config";
import { round } from "@/lib/fees";

export const dynamic = "force-dynamic";

const schema = z.object({
  mint: z.string().min(30),
  totalSol: z.number().positive(),
  note: z.string().max(200).optional(),
});

/**
 * Admin records creator fees received for a coin (e.g. after claiming creator
 * fees on Pump.fun). The developer share is calculated and stored with it.
 */
export async function POST(req: Request) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return fail("Invalid input");
  const coin = await db.coin.findUnique({ where: { mint: parsed.data.mint } });
  if (!coin) return fail("Coin not found", 404);
  const accrual = await db.feeAccrual.create({
    data: {
      coinId: coin.id,
      totalSol: parsed.data.totalSol,
      devSol: round(parsed.data.totalSol * DEV_SHARE),
      note: parsed.data.note ?? "",
    },
  });
  return ok({ accrual });
}

export async function GET(req: Request) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const accruals = await db.feeAccrual.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { coin: { select: { symbol: true, gameName: true, mint: true } } },
  });
  return ok({ accruals });
}
