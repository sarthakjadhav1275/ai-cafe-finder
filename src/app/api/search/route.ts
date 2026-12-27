import { NextRequest, NextResponse } from "next/server";
import { SearchRequestSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { loadCafesForUser } from "@/lib/cafe-query";
import { cleanFilters, rankCafes } from "@/lib/cafe-rules";
import { db } from "@/lib/db";
import { logEvent } from "@/lib/logger";
import { extractRawCafeFilters, hashQuery } from "@/lib/openai";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { safeErrorMessage } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = await checkRateLimitAsync(`search:${user.id}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait a moment." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = SearchRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const dbUser = await db.user.findUnique({
      where: { id: user.id },
      select: { aiDataConsent: true },
    });

    let rawFilters: Record<string, unknown> = {};
    let mode: "openai" | "rule-fallback" | "manual-validator" = "rule-fallback";
    let model: string | null = null;
    let cached = false;
    let notice: string | undefined;
    let inputTokens = 0;
    let outputTokens = 0;
    let estimatedCostUsd = 0;
    let queryHash = "empty";

    if (parsed.data.rawFilters) {
      rawFilters = parsed.data.rawFilters;
      mode = "manual-validator";
      queryHash = hashQuery(JSON.stringify(rawFilters));
    } else if (parsed.data.query) {
      queryHash = hashQuery(parsed.data.query);

      if (!parsed.data.forceRefresh) {
        const hit = await db.searchAnalysis.findFirst({
          where: { userId: user.id, queryHash, mode: { in: ["openai", "rule-fallback"] } },
          orderBy: { createdAt: "desc" },
        });
        if (hit && hit.rawJson && typeof hit.rawJson === "object" && !Array.isArray(hit.rawJson)) {
          rawFilters = hit.rawJson as Record<string, unknown>;
          mode = hit.mode === "openai" ? "openai" : "rule-fallback";
          model = hit.model;
          cached = true;
        }
      }

      if (!cached) {
        const startOfDay = new Date();
        startOfDay.setUTCHours(0, 0, 0, 0);
        const dailyLiveUsed = await db.searchAnalysis.count({
          where: { userId: user.id, mode: "openai", createdAt: { gte: startOfDay } },
        });

        const extracted = await extractRawCafeFilters({
          query: parsed.data.query,
          aiDataConsent: Boolean(dbUser?.aiDataConsent),
          dailyLiveUsed,
        });
        rawFilters = extracted.rawFilters;
        mode = extracted.mode;
        model = extracted.model;
        notice = extracted.notice;
        inputTokens = extracted.inputTokens;
        outputTokens = extracted.outputTokens;
        estimatedCostUsd = extracted.estimatedCostUsd;
      }
    }

    // CRITICAL Lab 4 rule: ALWAYS validate raw filters before querying/ranking
    const cleaned = cleanFilters(rawFilters);
    let cafes = await loadCafesForUser(user.id);

    if (parsed.data.neighborhood && parsed.data.neighborhood !== "all") {
      cafes = cafes.filter((c) => c.neighborhood === parsed.data.neighborhood);
    }
    if (parsed.data.onlyFriends) {
      cafes = cafes.filter((c) => c.friends.length > 0);
    }

    const { ranked, dropped } = rankCafes(cafes, cleaned.filters, {
      strictSeating: parsed.data.strictSeating,
    });

    if (!cached && (parsed.data.query || parsed.data.rawFilters)) {
      await db.searchAnalysis.create({
        data: {
          userId: user.id,
          queryHash,
          mode,
          model,
          rawJson: rawFilters as object,
          cleanJson: cleaned.filters as object,
          warnings: cleaned.warnings,
          matchedCount: ranked.length,
          droppedCount: dropped.length,
          inputTokens,
          outputTokens,
          estimatedCostUsd,
        },
      });
    }

    logEvent("info", "search.run", {
      userId: user.id,
      mode,
      cached,
      warnings: cleaned.warnings.length,
      matched: ranked.length,
      dropped: dropped.length,
    });

    return NextResponse.json({
      mode,
      model,
      cached,
      notice,
      rawFilters,
      cleanFilters: cleaned.filters,
      warnings: cleaned.warnings,
      droppedKeys: cleaned.droppedKeys,
      clippedKeys: cleaned.clippedKeys,
      ranked,
      dropped,
      usage: { inputTokens, outputTokens, estimatedCostUsd },
    });
  } catch (err) {
    logEvent("error", "search.error", { userId: user.id, err });
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to search cafes.") },
      { status: 500 }
    );
  }
}
