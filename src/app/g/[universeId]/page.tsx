import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Stable link stored in coin metadata: /g/<universeId> → coin page. */
export default async function GameRedirect({ params }: { params: { universeId: string } }) {
  const coin = await db.coin.findUnique({ where: { universeId: params.universeId }, select: { mint: true } });
  if (!coin) notFound();
  redirect(`/coin/${coin.mint}`);
}
