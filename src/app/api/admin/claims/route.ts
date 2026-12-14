import { z } from "zod";
import { db } from "@/lib/db";
import { fail, ok, isAdmin } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const claims = await db.claim.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return ok({ claims });
}

const schema = z.object({
  id: z.string(),
  status: z.enum(["paid", "rejected"]),
  payoutTx: z.string().optional(),
});

/** Admin marks a claim as paid (with the payout transaction) or rejected. */
export async function PATCH(req: Request) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return fail("Invalid input");
  const { id, status, payoutTx } = parsed.data;
  if (status === "paid" && !payoutTx) return fail("Add the payout transaction signature");
  const claim = await db.claim.update({ where: { id }, data: { status, payoutTx } });
  return ok({ claim });
}
