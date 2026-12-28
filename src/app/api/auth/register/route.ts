import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { RegisterSchema } from "@/lib/ai-schemas";
import { db } from "@/lib/db";
import { logEvent } from "@/lib/logger";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { safeErrorMessage } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function slugHandle(email: string): string {
  const base = email.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 18);
  const suffix = Math.floor(100 + Math.random() * 899);
  return `${base || "user"}_${suffix}`;
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "local";

  const rl = await checkRateLimitAsync(`register:${ip}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many sign-up attempts. Please try again shortly." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const existing = await db.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    let handle = parsed.data.handle || slugHandle(parsed.data.email);
    const handleTaken = await db.user.findUnique({
      where: { handle },
      select: { id: true },
    });
    if (handleTaken) {
      if (parsed.data.handle) {
        return NextResponse.json(
          { error: "That handle is already taken." },
          { status: 409 }
        );
      }
      handle = slugHandle(parsed.data.email);
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const user = await db.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        handle,
        passwordHash,
        city: "Mumbai",
        aiDataConsent: false,
      },
      select: { id: true, name: true, email: true, handle: true },
    });

    logEvent("info", "auth.register", { userId: user.id });
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    logEvent("error", "auth.register.error", { err });
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to create account.") },
      { status: 500 }
    );
  }
}

