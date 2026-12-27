import { NextRequest, NextResponse } from "next/server";
import { FriendActionSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logEvent } from "@/lib/logger";
import { safeErrorMessage } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = FriendActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  try {
    const existing = await db.friendship.findFirst({
      where: { id, addresseeId: user.id, status: "PENDING" },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Pending request not found." },
        { status: 404 }
      );
    }

    const updated = await db.friendship.update({
      where: { id },
      data: { status: parsed.data.action === "accept" ? "ACCEPTED" : "DECLINED" },
    });

    logEvent("info", "friends.respond", {
      userId: user.id,
      friendshipId: id,
      status: updated.status,
    });
    return NextResponse.json({ friendship: updated });
  } catch (err) {
    logEvent("error", "friends.respond.error", { userId: user.id, err });
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to update friend request.") },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  try {
    const existing = await db.friendship.findFirst({
      where: {
        id,
        OR: [{ requesterId: user.id }, { addresseeId: user.id }],
      },
    });
    if (!existing) {
      return NextResponse.json({ error: "Friendship not found." }, { status: 404 });
    }
    await db.friendship.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to remove friendship.") },
      { status: 500 }
    );
  }
}
