import { z } from "zod";
import { db } from "@/lib/db";
import { fail, ok, freshTimestamp } from "@/lib/api";
import { devBalance } from "@/lib/fees";
import { isValidPubkey, verifyWalletSignature } from "@/lib/solana";
import { walletProofMessage } from "@/lib/config";

export const dynamic = "force-dynamic";

/** GET /api/claims?wallet=... → games this wallet is verified for, with balances. */
export async function GET(req: Request) {
  const wallet = new URL(req.url).searchParams.get("wallet") || "";
  if (!isValidPubkey(wallet)) return fail("Invalid wallet");

  const verifications = await db.verification.findMany({ where: { wallet, status: "verified" } });
  const games = await Promise.all(
    verifications.map(async (v) => {
      const coin = await db.coin.findUnique({ where: { universeId: v.universeId }, select: { mint: true, symbol: true } });
      const claims = await db.claim.findMany({ where: { universeId: v.universeId }, orderBy: { createdAt: "desc" }, take: 20 });
      return {
        universeId: v.universeId,
        gameName: v.gameName,
        coin,
        balance: await devBalance(v.universeId),
        claims: claims.map((c) => ({ ...c, createdAt: c.createdAt.toISOString(), updatedAt: c.updatedAt.toISOString() })),
      };
    }),
  );
  const pending = await db.verification.findMany({
    where: { wallet, status: "pending" },
    select: { id: true, gameName: true, code: true },
  });
  return ok({ games, pending });
}

const postSchema = z.object({
  universeId: z.string().regex(/^\d+$/),
  wallet: z.string().refine(isValidPubkey),
  ts: z.number(),
  signature: z.string().min(40),
});

/** POST → request a payout of the full available balance to the verified wallet. */
export async function POST(req: Request) {
  const parsed = postSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return fail("Invalid input");
  const { universeId, wallet, ts, signature } = parsed.data;

  if (!freshTimestamp(ts)) return fail("Signature expired, try again");
  const message = walletProofMessage("claim-fees", universeId, wallet, ts);
  if (!verifyWalletSignature(message, signature, wallet)) return fail("Wallet signature is invalid", 401);

  const v = await db.verification.findFirst({ where: { universeId, wallet, status: "verified" } });
  if (!v) return fail("This wallet is not the verified developer wallet for this game", 403);

  const balance = await devBalance(universeId);
  if (balance.available < 0.001) return fail("Nothing to claim yet");

  const claim = await db.claim.create({
    data: { universeId, wallet, amountSol: balance.available, status: "pending" },
  });
  return ok({ claim });
}
