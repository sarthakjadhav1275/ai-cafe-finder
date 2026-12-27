import { NextRequest, NextResponse } from "next/server";
import { SavedToggleSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { loadCafesForUser } from "@/lib/cafe-query";
import { rankCafes } from "@/lib/cafe-rules";
import { db } from "@/lib/db";
import { safeErrorMessage } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const cafes = (await loadCafesForUser(user.id)).filter((c) => c.saved);
    const { ranked } = rankCafes(cafes, {});
    return NextResponse.json({ saved: ranked });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to load saved cafes.") },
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

  const parsed = SavedToggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "cafeId is required." }, { status: 400 });
  }

  try {
    const cafe = await db.cafe.findUnique({
      where: { id: parsed.data.cafeId },
      select: { id: true },
    });
    if (!cafe) {
      return NextResponse.json({ error: "Cafe not found." }, { status: 404 });
    }

    const existing = await db.savedCafe.findUnique({
      where: { userId_cafeId: { userId: user.id, cafeId: cafe.id } },
    });
    if (existing) {
      await db.savedCafe.delete({ where: { id: existing.id } });
      return NextResponse.json({ saved: false, cafeId: cafe.id });
    }
    await db.savedCafe.create({ data: { userId: user.id, cafeId: cafe.id } });
    return NextResponse.json({ saved: true, cafeId: cafe.id });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to update saved cafe.") },
      { status: 500 }
    );
  }
}
