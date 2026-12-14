import { z } from "zod";
import { db } from "@/lib/db";
import { fail, ok, clientIp, rateLimit } from "@/lib/api";
import { getGameFromInput } from "@/lib/roblox";
import { uploadImage, uploadMetadata } from "@/lib/pinata";
import { createPumpCoin, isValidPubkey, solToLamports, verifyLaunchPayment } from "@/lib/solana";
import { LAUNCH_FEE_SOL, SITE_URL } from "@/lib/config";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const schema = z.object({
  gameUrl: z.string().min(3),
  name: z.string().trim().min(2).max(32),
  symbol: z
    .string()
    .trim()
    .min(2)
    .max(10)
    .regex(/^[A-Za-z0-9]+$/, "Ticker can only use letters and numbers")
    .transform((s) => s.toUpperCase()),
  description: z.string().trim().max(500).default(""),
  twitter: z.string().trim().url().optional().or(z.literal("")),
  telegram: z.string().trim().url().optional().or(z.literal("")),
  payer: z.string().refine(isValidPubkey, "Invalid wallet"),
  paymentSig: z.string().min(40).max(120),
});

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/**
 * POST /api/launch (multipart/form-data)
 * 1. checks the game and that it has no coin yet
 * 2. verifies the launch-fee payment on-chain (each signature works once)
 * 3. uploads image + metadata to IPFS
 * 4. creates the coin on Pump.fun with the platform wallet as creator
 */
export async function POST(req: Request) {
  if (!rateLimit(`launch:${clientIp(req)}`, 5, 10 * 60_000)) return fail("Too many launches, slow down", 429);

  const form = await req.formData();
  const parsed = schema.safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message || "Invalid input");
  const input = parsed.data;

  // 1. Game
  let game;
  try {
    game = await getGameFromInput(input.gameUrl);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Game not found", 404);
  }
  const existing = await db.coin.findUnique({ where: { universeId: game.universeId } });
  if (existing) return fail(`${game.name} already has a coin: $${existing.symbol}`, 409);

  // 2. Payment: lock the signature so it can't be used twice at the same time.
  const sig = input.paymentSig;
  const prior = await db.payment.findUnique({ where: { signature: sig } });
  if (prior) {
    if (prior.payer !== input.payer) return fail("Payment belongs to another wallet", 403);
    const locked = await db.payment.updateMany({ where: { signature: sig, status: "available" }, data: { status: "pending" } });
    if (locked.count === 0) return fail("This payment was already used", 409);
  } else {
    try {
      const lamports = await verifyLaunchPayment(sig, input.payer, solToLamports(LAUNCH_FEE_SOL));
      await db.payment.create({ data: { signature: sig, payer: input.payer, lamports: BigInt(lamports), status: "pending" } });
    } catch (e) {
      return fail(e instanceof Error ? e.message : "Payment check failed", 402);
    }
  }

  try {
    // 3. Image: user upload, or the game's icon.
    const file = form.get("image");
    let imageBlob: Blob | null = null;
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_IMAGE_BYTES) throw new Error("Image must be under 2 MB");
      if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error("Image must be PNG, JPG, WEBP or GIF");
      imageBlob = file;
    } else if (game.iconUrl) {
      const r = await fetch(game.iconUrl);
      if (r.ok) imageBlob = await r.blob();
    }
    if (!imageBlob) throw new Error("Please upload an image for the coin");

    const imageUri = await uploadImage(imageBlob, "image.png");
    const description =
      input.description ||
      `Fan coin for the Roblox game "${game.name}" by ${game.creatorName}. Not affiliated with Roblox Corporation.`;
    const metadataUri = await uploadMetadata({
      name: input.name,
      symbol: input.symbol,
      description,
      image: imageUri,
      website: `${SITE_URL}/g/${game.universeId}`,
      twitter: input.twitter || undefined,
      telegram: input.telegram || undefined,
    });

    // 4. Create on Pump.fun
    const { mint, signature } = await createPumpCoin({ name: input.name, symbol: input.symbol, uri: metadataUri });

    const coin = await db.coin.create({
      data: {
        mint,
        name: input.name,
        symbol: input.symbol,
        description,
        imageUri,
        metadataUri,
        universeId: game.universeId,
        placeId: game.placeId,
        gameName: game.name,
        creatorName: game.creatorName,
        creatorType: game.creatorType,
        launchedBy: input.payer,
        createTx: signature,
      },
    });
    await db.payment.update({ where: { signature: sig }, data: { status: "consumed" } });
    return ok({ mint: coin.mint, signature });
  } catch (e) {
    // Release the payment so the user can retry without paying again.
    await db.payment.update({ where: { signature: sig }, data: { status: "available" } }).catch(() => {});
    console.error("launch failed", e);
    return fail(e instanceof Error ? e.message : "Launch failed", 500);
  }
}
