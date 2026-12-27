import { NextRequest, NextResponse } from "next/server";
import { getRequiredUser } from "@/lib/auth";
import { loadCafesForUser } from "@/lib/cafe-query";
import { computeLabels, rankCafes } from "@/lib/cafe-rules";
import { logEvent } from "@/lib/logger";
import { safeErrorMessage } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;

  try {
    const all = await loadCafesForUser(user.id);
    const found = all.find((c) => c.id === id || c.slug === id);
    if (!found) {
      return NextResponse.json({ error: "Cafe not found." }, { status: 404 });
    }
    const { ranked } = rankCafes([found], {});
    return NextResponse.json({
      match: ranked[0],
      labels: computeLabels(found),
    });
  } catch (err) {
    logEvent("error", "cafes.get.error", { userId: user.id, cafeId: id, err });
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to load cafe.") },
      { status: 500 }
    );
  }
}
