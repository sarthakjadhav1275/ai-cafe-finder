import { db } from "@/lib/db";

/**
 * Returns the IDs of all ACCEPTED friends for a given user (bidirectional).
 * Enforces application-layer parity with `prisma/rls.sql`.
 */
export async function getAcceptedFriendIds(userId: string): Promise<string[]> {
  const rows = await db.friendship.findMany({
    where: {
      status: "ACCEPTED",
      OR: [{ requesterId: userId }, { addresseeId: userId }],
    },
    select: {
      requesterId: true,
      addresseeId: true,
    },
  });

  const ids = new Set<string>();
  for (const row of rows) {
    ids.add(row.requesterId === userId ? row.addresseeId : row.requesterId);
  }
  return Array.from(ids);
}

/**
 * Returns true if `viewerId` and `authorId` are the same user or ACCEPTED friends.
 */
export async function canViewFriendsRecommendations(
  viewerId: string,
  authorId: string
): Promise<boolean> {
  if (viewerId === authorId) return true;
  const link = await db.friendship.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { requesterId: viewerId, addresseeId: authorId },
        { requesterId: authorId, addresseeId: viewerId },
      ],
    },
    select: { id: true },
  });
  return Boolean(link);
}
