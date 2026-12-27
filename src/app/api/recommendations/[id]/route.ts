import { NextRequest, NextResponse } from "next/server";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logEvent } from "@/lib/logger";
import { safeErrorMessage } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  try {
    const existing = await db.recommendation.findFirst({
      where: { id, userId: user.id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Recommendation not found." },
        { status: 404 }
      );
    }
    await db.recommendation.delete({ where: { id } });
    logEvent("info", "recommendations.delete", { userId: user.id, recId: id });
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    logEvent("error", "recommendations.delete.error", { userId: user.id, err });
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to delete recommendation.") },
      { status: 500 }
    );
  }
}
