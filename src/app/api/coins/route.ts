import { ok } from "@/lib/api";
import { listCoins } from "@/lib/coins";

export const dynamic = "force-dynamic";

/** GET /api/coins?sort=new|volume|mcap&q=search */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const coins = await listCoins({
    sort: (sp.get("sort") as "new" | "volume" | "mcap") || "new",
    q: sp.get("q") || undefined,
    limit: Math.min(Number(sp.get("limit") || 60), 100),
  });
  return ok({ coins });
}
