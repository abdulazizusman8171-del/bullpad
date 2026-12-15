import { z } from "zod";
import { db } from "@/lib/db";
import { fail, ok, clientIp, rateLimit } from "@/lib/api";
import { uploadImage, uploadMetadata } from "@/lib/pinata";
import { buildCreateTx, isValidPubkey, solToLamports, verifyLaunchPayment } from "@/lib/solana";
import { LAUNCH_FEE_SOL } from "@/lib/config";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const url = z.string().trim().url().max(200).optional().or(z.literal(""));
const schema = z.object({
  name: z.string().trim().min(2).max(32),
  symbol: z
    .string()
    .trim()
    .min(2)
    .max(10)
    .regex(/^[A-Za-z0-9]+$/, "Ticker can only use letters and numbers")
    .transform((s) => s.toUpperCase()),
  description: z.string().trim().max(500).default(""),
  website: url,
  twitter: url,
  telegram: url,
  devBuySol: z.coerce.number().min(0).max(85).default(0),
  creator: z.string().refine(isValidPubkey, "Invalid wallet"),
  mint: z.string().refine(isValidPubkey, "Invalid mint"),
  paymentSig: z.string().min(40).max(120),
});

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/**
 * POST /api/launch/prepare (multipart/form-data)
 * 1. verifies the launch-fee payment on-chain (each payment launches one coin)
 * 2. uploads image + metadata to IPFS
 * 3. returns an unsigned Pump.fun create transaction for the creator to sign
 *
 * The server never holds a private key: the creator's wallet signs and pays.
 */
export async function POST(req: Request) {
  if (!rateLimit(`prepare:${clientIp(req)}`, 10, 10 * 60_000)) return fail("Too many launches, slow down", 429);

  const form = await req.formData();
  const parsed = schema.safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message || "Invalid input");
  const input = parsed.data;

  const image = form.get("image");
  if (!(image instanceof File) || image.size === 0) return fail("Add an image for your coin");
  if (image.size > MAX_IMAGE_BYTES) return fail("Image must be under 4 MB");
  if (!/^image\/(png|jpeg|webp|gif)$/.test(image.type)) return fail("Image must be PNG, JPG, WEBP or GIF");

  // Payment: new → verify on-chain; existing → must be unused or prepared for this same mint (retry).
  const sig = input.paymentSig;
  const prior = await db.payment.findUnique({ where: { signature: sig } });
  if (prior) {
    if (prior.payer !== input.creator) return fail("Payment belongs to another wallet", 403);
    if (prior.status === "consumed") return fail("This payment was already used", 409);
  } else {
    try {
      const lamports = await verifyLaunchPayment(sig, input.creator, solToLamports(LAUNCH_FEE_SOL));
      await db.payment.create({ data: { signature: sig, payer: input.creator, lamports: BigInt(lamports), status: "available" } });
    } catch (e) {
      return fail(e instanceof Error ? e.message : "Payment check failed", 402);
    }
  }

  try {
    const imageUri = await uploadImage(image, image.name || "image.png");
    const metadataUri = await uploadMetadata({
      name: input.name,
      symbol: input.symbol,
      description: input.description,
      image: imageUri,
      website: input.website || undefined,
      twitter: input.twitter || undefined,
      telegram: input.telegram || undefined,
    });
    const tx = await buildCreateTx({
      creator: input.creator,
      mint: input.mint,
      name: input.name,
      symbol: input.symbol,
      uri: metadataUri,
      devBuySol: input.devBuySol,
    });

    const draft = {
      name: input.name,
      symbol: input.symbol,
      description: input.description,
      imageUri,
      metadataUri,
      website: input.website || null,
      twitter: input.twitter || null,
      telegram: input.telegram || null,
    };
    // Only a not-yet-consumed payment can be (re)prepared.
    const updated = await db.payment.updateMany({
      where: { signature: sig, status: { in: ["available", "prepared"] } },
      data: { status: "prepared", mint: input.mint, draft: JSON.stringify(draft) },
    });
    if (updated.count === 0) return fail("This payment was already used", 409);

    return ok({ tx, imageUri, metadataUri });
  } catch (e) {
    console.error("prepare failed", e);
    return fail(e instanceof Error ? e.message : "Could not prepare launch", 500);
  }
}
