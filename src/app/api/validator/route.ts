import { NextRequest, NextResponse } from "next/server";
import { ValidatorRequestSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { loadCafesForUser } from "@/lib/cafe-query";
import { cleanFilters, rankCafes } from "@/lib/cafe-rules";
import { safeErrorMessage } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = ValidatorRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  let rawPayload: unknown;
  try {
    rawPayload = JSON.parse(parsed.data.rawJson);
  } catch {
    return NextResponse.json(
      { error: "Input is not valid JSON. Check quotes, commas, and braces." },
      { status: 400 }
    );
  }

  try {
    const cleaned = cleanFilters(rawPayload);
    const cafes = await loadCafesForUser(user.id);
    const { ranked, dropped } = rankCafes(cafes, cleaned.filters, {
      strictSeating: parsed.data.strictSeating,
    });

    return NextResponse.json({
      rawPayload,
      cleanFilters: cleaned.filters,
      warnings: cleaned.warnings,
      droppedKeys: cleaned.droppedKeys,
      clippedKeys: cleaned.clippedKeys,
      rankedCount: ranked.length,
      droppedCount: dropped.length,
      ranked: ranked.slice(0, 10),
      dropped,
    });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to validate filter payload.") },
      { status: 500 }
    );
  }
}

