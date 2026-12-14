import "server-only";

/** Public Roblox web APIs (no key needed). */
export type RobloxGame = {
  universeId: string;
  placeId: string;
  name: string;
  description: string;
  creatorName: string;
  creatorId: string;
  creatorType: "User" | "Group";
  playing: number;
  visits: number;
  favorites: number;
  upVotes: number;
  downVotes: number;
  iconUrl: string | null;
  url: string;
};

/** Accepts https://www.roblox.com/games/123456/Name, roblox.com/games/123456, or a raw place id. */
export function parsePlaceId(input: string): string | null {
  const trimmed = input.trim();
  if (/^\d{3,15}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    if (!/(^|\.)roblox\.com$/.test(url.hostname)) return null;
    const m = url.pathname.match(/\/games\/(\d{3,15})/);
    if (m) return m[1];
    const q = url.searchParams.get("placeId");
    return q && /^\d+$/.test(q) ? q : null;
  } catch {
    return null;
  }
}

async function getJson<T>(url: string, revalidate = 60): Promise<T> {
  const res = await fetch(url, { next: { revalidate }, headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`Roblox API ${res.status} for ${url}`);
  return res.json() as Promise<T>;
}

export async function universeFromPlace(placeId: string): Promise<string> {
  const data = await getJson<{ universeId: number | null }>(
    `https://apis.roblox.com/universes/v1/places/${placeId}/universe`,
    3600,
  );
  if (!data.universeId) throw new Error("Game not found");
  return String(data.universeId);
}

/**
 * Fetches game details. `fresh` skips the cache (used for verification so a
 * developer's description change is seen immediately).
 */
export async function getGame(universeId: string, fresh = false): Promise<RobloxGame> {
  const rv = fresh ? 0 : 60;
  const [games, votes, icons] = await Promise.all([
    getJson<{ data: any[] }>(`https://games.roblox.com/v1/games?universeIds=${universeId}`, rv),
    getJson<{ data: any[] }>(`https://games.roblox.com/v1/games/votes?universeIds=${universeId}`, rv).catch(
      () => ({ data: [] }),
    ),
    getJson<{ data: any[] }>(
      `https://thumbnails.roblox.com/v1/games/icons?universeIds=${universeId}&size=512x512&format=Png&isCircular=false`,
      3600,
    ).catch(() => ({ data: [] })),
  ]);
  const g = games.data?.[0];
  if (!g) throw new Error("Game not found");
  const v = votes.data?.[0] ?? {};
  const icon = icons.data?.[0];
  return {
    universeId: String(g.id),
    placeId: String(g.rootPlaceId),
    name: g.name,
    description: g.description ?? "",
    creatorName: g.creator?.name ?? "Unknown",
    creatorId: String(g.creator?.id ?? ""),
    creatorType: g.creator?.type === "Group" ? "Group" : "User",
    playing: g.playing ?? 0,
    visits: g.visits ?? 0,
    favorites: g.favoritedCount ?? 0,
    upVotes: v.upVotes ?? 0,
    downVotes: v.downVotes ?? 0,
    iconUrl: icon?.state === "Completed" ? icon.imageUrl : null,
    url: `https://www.roblox.com/games/${g.rootPlaceId}`,
  };
}

export async function getGameFromInput(input: string, fresh = false): Promise<RobloxGame> {
  const placeId = parsePlaceId(input);
  if (!placeId) throw new Error("That doesn't look like a Roblox game link");
  const universeId = await universeFromPlace(placeId);
  return getGame(universeId, fresh);
}
