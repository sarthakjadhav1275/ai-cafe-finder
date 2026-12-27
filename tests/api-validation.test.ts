import { describe, expect, it } from "vitest";
import {
  DeleteAccountSchema,
  FriendRequestSchema,
  RecommendationSchema,
  RegisterSchema,
} from "@/lib/ai-schemas";
import { cleanFilters } from "@/lib/cafe-rules";
import { parseQueryRuleBased } from "@/lib/nl-parser";
import { checkRateLimit, resetRateLimitKey } from "@/lib/rate-limit";

describe("NL rule-fallback parser + validator pipeline", () => {
  it("parses quiet cozy studying query into clean validated filters", () => {
    const raw = parseQueryRuleBased(
      "Quiet cozy cafe with sofa seating, fast wifi and outlets for studying"
    );
    const { filters, warnings } = cleanFilters(raw);
    expect(warnings).toEqual([]);
    expect(filters.outlets).toBe(true);
    expect(filters.noise_max).toBe(2);
    expect(filters.wifi_min).toBe(4);
    expect(filters.vibe).toEqual(expect.arrayContaining(["cozy", "quiet"]));
    expect(filters.seating).toEqual(["sofa"]);
  });

  it("handles unplugged outdoor reading without forcing outlets", () => {
    const raw = parseQueryRuleBased("Silent outdoor reading cafe, no outlets needed");
    const { filters } = cleanFilters(raw);
    expect(filters.outlets).toBe(false);
    expect(filters.noise_max).toBe(1);
    expect(filters.seating).toEqual(["outdoor"]);
  });

  it("clips extreme numeric cues from user text safely", () => {
    const raw = parseQueryRuleBased("wifi 99 and noise max 0");
    const { filters, warnings } = cleanFilters(raw);
    expect(filters.wifi_min).toBe(5);
    expect(filters.noise_max).toBe(1);
    expect(warnings).toEqual(
      expect.arrayContaining(["clipped: wifi_min", "clipped: noise_max"])
    );
  });
});

describe("Security schemas & rate limiting", () => {
  it("enforces password length and valid handle regex on register", () => {
    expect(
      RegisterSchema.safeParse({
        name: "Test",
        email: "t@example.com",
        password: "short",
      }).success
    ).toBe(false);

    expect(
      RegisterSchema.safeParse({
        name: "Test",
        email: "t@example.com",
        handle: "bad handle!",
        password: "ValidPassword123",
      }).success
    ).toBe(false);
  });

  it("restricts recommendation tags and visibility enum", () => {
    expect(
      RecommendationSchema.safeParse({
        cafeId: "c1",
        note: "Great spot",
        visibility: "PUBLIC",
      }).success
    ).toBe(false);

    expect(
      RecommendationSchema.safeParse({
        cafeId: "c1",
        note: "Great quiet desk space",
        recommendedFor: ["studying"],
        visibility: "FRIENDS",
      }).success
    ).toBe(true);
  });

  it("requires explicit DELETE literal for account removal", () => {
    expect(DeleteAccountSchema.safeParse({ confirm: "delete" }).success).toBe(false);
    expect(DeleteAccountSchema.safeParse({ confirm: "DELETE" }).success).toBe(true);
  });

  it("validates friend handle/email input", () => {
    expect(FriendRequestSchema.safeParse({ handleOrEmail: "a" }).success).toBe(false);
    expect(FriendRequestSchema.safeParse({ handleOrEmail: "@ann" }).success).toBe(true);
  });

  it("enforces in-memory sliding window rate limit", () => {
    const key = "vitest:cafe:rl";
    resetRateLimitKey(key);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(false);
    resetRateLimitKey(key);
  });
});
