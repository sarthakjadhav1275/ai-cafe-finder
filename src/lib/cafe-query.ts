import { db } from "@/lib/db";
import { getAcceptedFriendIds } from "@/lib/friendships";
import type { CafeRecordInput } from "@/lib/cafe-rules";

export interface HydratedCafe extends CafeRecordInput {
  slug: string;
  neighborhood: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  priceTier: number;
  hours: string;
  specialty: string;
  summary: string;
  source: string;
  saved: boolean;
  friendRecommendations: Array<{
    id: string;
    userId: string;
    authorName: string;
    authorHandle: string;
    note: string;
    recommendedFor: string[];
    visibility: "FRIENDS" | "PRIVATE";
    isOwn: boolean;
    createdAt: string;
  }>;
}

/**
 * Loads cafes for a signed-in user with STRICT friend-privacy scoping:
 * - Only returns the viewer's own recommendations (FRIENDS or PRIVATE)
 * - Plus ACCEPTED friends' recommendations whose visibility is FRIENDS
 * - Strangers' recommendations and friends' PRIVATE drafts are NEVER returned.
 */
export async function loadCafesForUser(userId: string): Promise<HydratedCafe[]> {
  const friendIds = await getAcceptedFriendIds(userId);
  const [cafes, savedRows, recRows] = await Promise.all([
    db.cafe.findMany({ orderBy: { name: "asc" } }),
    db.savedCafe.findMany({ where: { userId }, select: { cafeId: true } }),
    db.recommendation.findMany({
      where: {
        OR: [
          { userId },
          ...(friendIds.length > 0
            ? [{ userId: { in: friendIds }, visibility: "FRIENDS" as const }]
            : []),
        ],
      },
      include: {
        user: { select: { id: true, name: true, handle: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const savedSet = new Set(savedRows.map((s) => s.cafeId));
  const recsByCafe = new Map<string, HydratedCafe["friendRecommendations"]>();
  const friendIdsByCafe = new Map<string, string[]>();

  for (const r of recRows) {
    const list = recsByCafe.get(r.cafeId) ?? [];
    list.push({
      id: r.id,
      userId: r.userId,
      authorName: r.user.name,
      authorHandle: r.user.handle,
      note: r.note,
      recommendedFor: r.recommendedFor,
      visibility: r.visibility,
      isOwn: r.userId === userId,
      createdAt: r.createdAt.toISOString(),
    });
    recsByCafe.set(r.cafeId, list);

    // Only accepted FRIENDS count toward friend boost (never own recs!)
    if (r.userId !== userId && r.visibility === "FRIENDS") {
      const fList = friendIdsByCafe.get(r.cafeId) ?? [];
      fList.push(r.user.handle || r.userId);
      friendIdsByCafe.set(r.cafeId, fList);
    }
  }

  return cafes.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    neighborhood: c.neighborhood,
    city: c.city,
    address: c.address,
    latitude: c.latitude,
    longitude: c.longitude,
    wifiRating: c.wifiRating,
    noiseLevel: c.noiseLevel,
    hasOutlets: c.hasOutlets,
    vibes: c.vibes,
    seating: c.seating,
    priceTier: c.priceTier,
    hours: c.hours,
    specialty: c.specialty,
    summary: c.summary,
    source: c.source,
    saved: savedSet.has(c.id),
    friends: friendIdsByCafe.get(c.id) ?? [],
    friendRecommendations: recsByCafe.get(c.id) ?? [],
  }));
}
