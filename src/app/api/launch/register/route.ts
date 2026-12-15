import { z } from "zod";
import { db } from "@/lib/db";
import { fail, ok } from "@/lib/api";
import { isValidPubkey, verifyCreateTx } from "@/lib/solana";

export const dynamic = "force-dynamic";

const schema = z.object({
  paymentSig: z.string().min(40).max(120),
  mint: z.string().refine(isValidPubkey),
  signature: z.string().min(40).max(120),
});

/**
 * POST /api/launch/register — called after the creator's wallet sent the create
 * transaction. Checks it on-chain, then lists the coin on BullPad.
 */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return fail("Invalid input");
  const { paymentSig, mint, signature } = parsed.data;

  const payment = await db.payment.findUnique({ where: { signature: paymentSig } });
  if (!payment || payment.mint !== mint || !payment.draft) return fail("No prepared launch for this coin", 404);

  const existing = await db.coin.findUnique({ where: { mint } });
  if (existing) return ok({ mint });

  try {
    await verifyCreateTx(signature, payment.payer, mint);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not verify launch", 400);
  }

  const d = JSON.parse(payment.draft);
  await db.$transaction([
    db.coin.create({
      data: {
        mint,
        name: d.name,
        symbol: d.symbol,
        description: d.description,
        imageUri: d.imageUri,
        metadataUri: d.metadataUri,
        website: d.website,
        twitter: d.twitter,
        telegram: d.telegram,
        creator: payment.payer,
        createTx: signature,
      },
    }),
    db.payment.update({ where: { signature: paymentSig }, data: { status: "consumed" } }),
  ]);
  return ok({ mint });
}
