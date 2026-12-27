import { NextRequest, NextResponse } from "next/server";
import { PrivacyUpdateSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOpenAIDailyLimit, isOpenAIConfigured } from "@/lib/openai";
import { getRateLimitDriver } from "@/lib/rate-limit";
import { safeErrorMessage } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const startOfMonth = new Date(
      Date.UTC(startOfDay.getUTCFullYear(), startOfDay.getUTCMonth(), 1)
    );

    const [profile, friendsCount, recsCount, savedCount, searchesCount, dailyLive, todayAgg, monthAgg] =
      await Promise.all([
        db.user.findUnique({
          where: { id: user.id },
          select: {
            id: true,
            name: true,
            email: true,
            handle: true,
            city: true,
            aiDataConsent: true,
            createdAt: true,
          },
        }),
        db.friendship.count({
          where: {
            status: "ACCEPTED",
            OR: [{ requesterId: user.id }, { addresseeId: user.id }],
          },
        }),
        db.recommendation.count({ where: { userId: user.id } }),
        db.savedCafe.count({ where: { userId: user.id } }),
        db.searchAnalysis.count({ where: { userId: user.id } }),
        db.searchAnalysis.count({
          where: { userId: user.id, mode: "openai", createdAt: { gte: startOfDay } },
        }),
        db.searchAnalysis.aggregate({
          where: { userId: user.id, mode: "openai", createdAt: { gte: startOfDay } },
          _sum: { estimatedCostUsd: true },
        }),
        db.searchAnalysis.aggregate({
          where: { userId: user.id, mode: "openai", createdAt: { gte: startOfMonth } },
          _sum: { estimatedCostUsd: true },
        }),
      ]);

    const dailyLimit = getOpenAIDailyLimit();
    return NextResponse.json({
      user: profile,
      counts: {
        friends: friendsCount,
        recommendations: recsCount,
        savedCafes: savedCount,
        searches: searchesCount,
      },
      integrations: {
        openaiConfigured: isOpenAIConfigured(),
        googleMapsConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim()),
        mapProvider: "Leaflet + OpenStreetMap (no key required)",
        rateLimit: getRateLimitDriver(),
      },
      quota: {
        dailyLiveUsed: dailyLive,
        dailyLimit,
        dailyRemaining: Math.max(0, dailyLimit - dailyLive),
        todayCostUsd: todayAgg._sum.estimatedCostUsd ?? 0,
        monthCostUsd: monthAgg._sum.estimatedCostUsd ?? 0,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to load privacy settings.") },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = PrivacyUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid consent value." }, { status: 400 });
  }

  try {
    const updated = await db.user.update({
      where: { id: user.id },
      data: { aiDataConsent: parsed.data.aiDataConsent },
      select: { id: true, aiDataConsent: true },
    });
    return NextResponse.json({ user: updated });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to update privacy setting.") },
      { status: 500 }
    );
  }
}
