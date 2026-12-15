import { ok } from "@/lib/api";
import { listCoins } from "@/lib/coins";
import { isValidPubkey } from "@/lib/solana";

export const dynamic = "force-dynamic";

/** GET /api/coins?sort=new|volume|mcap&q=search&creator=wallet */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const creator = sp.get("creator") || undefined;
  const coins = await listCoins({
    sort: (sp.get("sort") as "new" | "volume" | "mcap") || "new",
    q: sp.get("q")?.slice(0, 60) || undefined,
    creator: creator && isValidPubkey(creator) ? creator : undefined,
    limit: Math.min(Number(sp.get("limit") || 60), 100),
  });
  return ok({ coins });
}
