import { NextRequest, NextResponse } from "next/server";
import { RecommendationSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getAcceptedFriendIds } from "@/lib/friendships";
import { logEvent } from "@/lib/logger";
import { safeErrorMessage } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const friendIds = await getAcceptedFriendIds(user.id);
    const rows = await db.recommendation.findMany({
      where: {
        OR: [
          { userId: user.id },
          ...(friendIds.length > 0
            ? [{ userId: { in: friendIds }, visibility: "FRIENDS" as const }]
            : []),
        ],
      },
      include: {
        user: { select: { id: true, name: true, handle: true } },
        cafe: {
          select: {
            id: true,
            slug: true,
            name: true,
            neighborhood: true,
            wifiRating: true,
            noiseLevel: true,
            hasOutlets: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    const recommendations = rows.map((r) => ({
      id: r.id,
      cafeId: r.cafeId,
      cafe: r.cafe,
      authorName: r.user.name,
      authorHandle: r.user.handle,
      note: r.note,
      recommendedFor: r.recommendedFor,
      visibility: r.visibility,
      isOwn: r.userId === user.id,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }));

    return NextResponse.json({ recommendations });
  } catch (err) {
    logEvent("error", "recommendations.list.error", { userId: user.id, err });
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to load recommendations.") },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = RecommendationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const cafe = await db.cafe.findUnique({
      where: { id: parsed.data.cafeId },
      select: { id: true },
    });
    if (!cafe) {
      return NextResponse.json({ error: "Cafe not found." }, { status: 404 });
    }

    // Upsert strictly enforces one recommendation per (userId, cafeId) — counts once!
    const rec = await db.recommendation.upsert({
      where: { userId_cafeId: { userId: user.id, cafeId: cafe.id } },
      update: {
        note: parsed.data.note,
        recommendedFor: parsed.data.recommendedFor,
        visibility: parsed.data.visibility,
      },
      create: {
        userId: user.id,
        cafeId: cafe.id,
        note: parsed.data.note,
        recommendedFor: parsed.data.recommendedFor,
        visibility: parsed.data.visibility,
      },
    });

    logEvent("info", "recommendations.upsert", {
      userId: user.id,
      cafeId: cafe.id,
      visibility: rec.visibility,
    });

    return NextResponse.json({ recommendation: rec }, { status: 201 });
  } catch (err) {
    logEvent("error", "recommendations.upsert.error", { userId: user.id, err });
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to save recommendation.") },
      { status: 500 }
    );
  }
}

