import { NextRequest, NextResponse } from "next/server";
import { FriendRequestSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logEvent } from "@/lib/logger";
import { safeErrorMessage } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rows = await db.friendship.findMany({
      where: {
        OR: [{ requesterId: user.id }, { addresseeId: user.id }],
      },
      include: {
        requester: { select: { id: true, name: true, handle: true } },
        addressee: { select: { id: true, name: true, handle: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    const accepted: Array<{
      friendshipId: string;
      userId: string;
      name: string;
      handle: string;
      since: string;
    }> = [];
    const incoming: Array<{
      friendshipId: string;
      userId: string;
      name: string;
      handle: string;
      sentAt: string;
    }> = [];
    const outgoing: Array<{
      friendshipId: string;
      userId: string;
      name: string;
      handle: string;
      sentAt: string;
    }> = [];

    for (const r of rows) {
      const other = r.requesterId === user.id ? r.addressee : r.requester;
      if (r.status === "ACCEPTED") {
        accepted.push({
          friendshipId: r.id,
          userId: other.id,
          name: other.name,
          handle: other.handle,
          since: r.updatedAt.toISOString(),
        });
      } else if (r.status === "PENDING") {
        if (r.addresseeId === user.id) {
          incoming.push({
            friendshipId: r.id,
            userId: other.id,
            name: other.name,
            handle: other.handle,
            sentAt: r.createdAt.toISOString(),
          });
        } else {
          outgoing.push({
            friendshipId: r.id,
            userId: other.id,
            name: other.name,
            handle: other.handle,
            sentAt: r.createdAt.toISOString(),
          });
        }
      }
    }

    return NextResponse.json({ accepted, incoming, outgoing });
  } catch (err) {
    logEvent("error", "friends.list.error", { userId: user.id, err });
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to load friends.") },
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

  const parsed = FriendRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const targetKey = parsed.data.handleOrEmail.trim().toLowerCase().replace(/^@/, "");

  try {
    const target = await db.user.findFirst({
      where: {
        OR: [{ handle: targetKey }, { email: targetKey }],
      },
      select: { id: true, name: true, handle: true },
    });

    if (!target) {
      return NextResponse.json(
        { error: "No user found with that handle or email." },
        { status: 404 }
      );
    }
    if (target.id === user.id) {
      return NextResponse.json(
        { error: "You cannot add yourself as a friend." },
        { status: 400 }
      );
    }

    const existing = await db.friendship.findFirst({
      where: {
        OR: [
          { requesterId: user.id, addresseeId: target.id },
          { requesterId: target.id, addresseeId: user.id },
        ],
      },
    });

    if (existing) {
      if (existing.status === "ACCEPTED") {
        return NextResponse.json({ error: "Already friends." }, { status: 409 });
      }
      if (existing.status === "PENDING") {
        return NextResponse.json(
          { error: "A friend request is already pending." },
          { status: 409 }
        );
      }
      const reopened = await db.friendship.update({
        where: { id: existing.id },
        data: { requesterId: user.id, addresseeId: target.id, status: "PENDING" },
      });
      return NextResponse.json({ friendship: reopened, target }, { status: 201 });
    }

    const friendship = await db.friendship.create({
      data: { requesterId: user.id, addresseeId: target.id, status: "PENDING" },
    });

    logEvent("info", "friends.request", { userId: user.id, targetId: target.id });
    return NextResponse.json({ friendship, target }, { status: 201 });
  } catch (err) {
    logEvent("error", "friends.request.error", { userId: user.id, err });
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to send friend request.") },
      { status: 500 }
    );
  }
}
