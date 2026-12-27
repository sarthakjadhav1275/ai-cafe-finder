import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isOpenAIConfigured } from "@/lib/openai";
import { getRateLimitDriver } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let dbHealthy = false;
  try {
    await db.$queryRaw`SELECT 1`;
    dbHealthy = true;
  } catch {
    dbHealthy = false;
  }

  return NextResponse.json(
    {
      status: dbHealthy ? "ok" : "degraded",
      db: dbHealthy ? "connected" : "unavailable",
      openaiConfigured: isOpenAIConfigured(),
      googleMapsConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim()),
      rateLimit: getRateLimitDriver(),
      mapProvider: "leaflet-openstreetmap",
      timestamp: new Date().toISOString(),
    },
    { status: dbHealthy ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
