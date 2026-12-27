import { NextResponse } from "next/server";
import { getRequiredUser } from "@/lib/auth";
import { loadCafesForUser } from "@/lib/cafe-query";
import { rankCafes } from "@/lib/cafe-rules";
import { logEvent } from "@/lib/logger";
import { safeErrorMessage } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const cafes = await loadCafesForUser(user.id);
    const { ranked } = rankCafes(cafes, {});
    const neighborhoods = Array.from(new Set(cafes.map((c) => c.neighborhood))).sort();
    return NextResponse.json({ cafes: ranked, neighborhoods, total: cafes.length });
  } catch (err) {
    logEvent("error", "cafes.list.error", { userId: user.id, err });
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to load cafes.") },
      { status: 500 }
    );
  }
}
