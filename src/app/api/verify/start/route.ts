import { z } from "zod";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { fail, ok, freshTimestamp, clientIp, rateLimit } from "@/lib/api";
import { getGameFromInput } from "@/lib/roblox";
import { verifyWalletSignature, isValidPubkey } from "@/lib/solana";
import { walletProofMessage } from "@/lib/config";

export const dynamic = "force-dynamic";

const schema = z.object({
  gameUrl: z.string().min(3),
  wallet: z.string().refine(isValidPubkey, "Invalid wallet"),
  ts: z.number(),
  signature: z.string().min(40),
});

/**
 * Step 1 of developer verification. The developer signs a message with the
 * payout wallet; we return a code to paste into the game's Roblox description.
 */
export async function POST(req: Request) {
  if (!rateLimit(`verify:${clientIp(req)}`, 10, 60_000)) return fail("Too many requests", 429);
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message || "Invalid input");
  const { gameUrl, wallet, ts, signature } = parsed.data;

  if (!freshTimestamp(ts)) return fail("Signature expired, try again");

  let game;
  try {
    game = await getGameFromInput(gameUrl);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Game not found", 404);
  }

  const message = walletProofMessage("verify-game", game.universeId, wallet, ts);
  if (!verifyWalletSignature(message, signature, wallet)) return fail("Wallet signature is invalid", 401);

  const existing = await db.verification.findFirst({
    where: { universeId: game.universeId, wallet, status: "pending" },
  });
  const code = existing?.code ?? `BULLPAD-${randomBytes(4).toString("hex").toUpperCase()}`;
  const v =
    existing ??
    (await db.verification.create({
      data: { universeId: game.universeId, placeId: game.placeId, gameName: game.name, wallet, code, status: "pending" },
    }));

  return ok({ id: v.id, code: v.code, game: { name: game.name, url: game.url, universeId: game.universeId } });
}
