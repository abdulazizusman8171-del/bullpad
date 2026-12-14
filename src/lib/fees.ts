import "server-only";
import { db } from "./db";

/** Developer balance for one game: dev share of accrued fees minus paid/pending claims. */
export async function devBalance(universeId: string) {
  const coin = await db.coin.findUnique({ where: { universeId }, select: { id: true } });
  const accrued = coin
    ? (await db.feeAccrual.aggregate({ where: { coinId: coin.id }, _sum: { devSol: true } }))._sum.devSol ?? 0
    : 0;
  const claims = await db.claim.findMany({
    where: { universeId, status: { in: ["pending", "paid"] } },
    select: { amountSol: true, status: true },
  });
  const paid = claims.filter((c) => c.status === "paid").reduce((s, c) => s + c.amountSol, 0);
  const pending = claims.filter((c) => c.status === "pending").reduce((s, c) => s + c.amountSol, 0);
  const available = Math.max(0, round(accrued - paid - pending));
  return { accrued: round(accrued), paid: round(paid), pending: round(pending), available };
}

export async function isVerified(universeId: string) {
  const v = await db.verification.findFirst({ where: { universeId, status: "verified" }, orderBy: { verifiedAt: "desc" } });
  return v;
}

export const round = (n: number) => Math.round(n * 1e9) / 1e9;
