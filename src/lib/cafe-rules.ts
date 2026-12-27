/**
 * Lab 4 — Deterministic AI Cafe Finder Rules
 * Direct TypeScript port of `cafe_ai_lab.py` from 5 AI Projects Roadmap.
 * Never pass raw model output straight into a database query — always run `cleanFilters`.
 */

export const ALLOWED_VIBES = ["cozy", "quiet", "lively", "minimal"] as const;
export const ALLOWED_SEATING = ["bar", "table", "sofa", "outdoor"] as const;
export const ALLOWED_LABELS = ["studying", "working", "dates"] as const;

export type CafeVibe = (typeof ALLOWED_VIBES)[number];
export type CafeSeating = (typeof ALLOWED_SEATING)[number];
export type CafeLabel = (typeof ALLOWED_LABELS)[number];

const VIBE_SET = new Set<string>(ALLOWED_VIBES);
const SEATING_SET = new Set<string>(ALLOWED_SEATING);

export interface CleanCafeFilters {
  noise_max?: number;
  wifi_min?: number;
  outlets?: boolean;
  vibe?: CafeVibe[];
  seating?: CafeSeating[];
}

export interface CleanFiltersResult {
  filters: CleanCafeFilters;
  warnings: string[];
  droppedKeys: string[];
  clippedKeys: string[];
}

export interface CafeRecordInput {
  id: string;
  name: string;
  wifiRating: number;
  noiseLevel: number;
  hasOutlets: boolean;
  vibes: string[];
  seating: string[];
  /** List of friend user IDs or handles recommending this cafe (duplicates allowed; counted once). */
  friends: string[];
}

export interface RankedCafeMatch<T extends CafeRecordInput = CafeRecordInput> {
  cafe: T;
  score: number;
  vibeFit: number;
  friendBoost: number;
  uniqueFriends: string[];
  matchedVibes: CafeVibe[];
  matchedSeating: CafeSeating[];
  labels: CafeLabel[];
  reasons: string[];
}

export interface DroppedCafeReason {
  cafeId: string;
  name: string;
  reason: "no outlets" | "too loud" | "slow wifi" | "missing seating";
  detail: string;
}

export interface RankCafesResult<T extends CafeRecordInput = CafeRecordInput> {
  ranked: RankedCafeMatch<T>[];
  dropped: DroppedCafeReason[];
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Validates and sanitizes raw model-extracted or user-pasted filter JSON.
 * Guarantees safe types, bounded integers [1..5], allowlisted vibes/seating,
 * and rejects unknown keys or boolean-as-integer confusion.
 */
export function cleanFilters(raw: unknown): CleanFiltersResult {
  const filters: CleanCafeFilters = {};
  const warnings: string[] = [];
  const droppedKeys: string[] = [];
  const clippedKeys: string[] = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      filters,
      warnings: ["bad type: root payload must be a JSON object"],
      droppedKeys: ["<root>"],
      clippedKeys,
    };
  }

  const record = raw as Record<string, unknown>;

  for (const [key, value] of Object.entries(record)) {
    if (key === "noise_max" || key === "wifi_min") {
      // Strictly reject booleans, strings, floats, NaN, null
      if (typeof value !== "number" || !Number.isInteger(value)) {
        warnings.push(`bad type: ${key}`);
        droppedKeys.push(key);
        continue;
      }
      const clipped = Math.max(1, Math.min(5, value));
      filters[key] = clipped;
      if (clipped !== value) {
        warnings.push(`clipped: ${key}`);
        clippedKeys.push(key);
      }
      continue;
    }

    if (key === "outlets") {
      if (typeof value !== "boolean") {
        warnings.push(`bad type: ${key}`);
        droppedKeys.push(key);
        continue;
      }
      filters.outlets = value;
      continue;
    }

    if (key === "vibe" || key === "seating") {
      if (!Array.isArray(value)) {
        warnings.push(`bad type: ${key}`);
        droppedKeys.push(key);
        continue;
      }
      const allowlist = key === "seating" ? SEATING_SET : VIBE_SET;
      const kept: string[] = [];
      const seen = new Set<string>();

      for (const entry of value) {
        if (typeof entry !== "string") {
          warnings.push(`unknown ${key}: ${String(entry)}`);
          continue;
        }
        const normalized = entry.trim().toLowerCase();
        if (allowlist.has(normalized)) {
          if (!seen.has(normalized)) {
            seen.add(normalized);
            kept.push(normalized);
          }
        } else {
          warnings.push(`unknown ${key}: ${entry}`);
        }
      }

      if (key === "vibe") {
        filters.vibe = kept as CafeVibe[];
      } else {
        filters.seating = kept as CafeSeating[];
      }
      continue;
    }

    warnings.push(`unknown key: ${key}`);
    droppedKeys.push(key);
  }

  return { filters, warnings, droppedKeys, clippedKeys };
}

/**
 * Computes deterministic use-case labels matching Lab 4 (`cafe_ai_lab.py`):
 * - studying: wifi >= 4, noise <= 2, outlets true
 * - working:  wifi >= 4, outlets true
 * - dates:    cozy vibe and noise in [2, 3]
 */
export function computeLabels(cafe: {
  wifiRating: number;
  noiseLevel: number;
  hasOutlets: boolean;
  vibes: string[];
}): CafeLabel[] {
  const labels: CafeLabel[] = [];
  const vibeSet = new Set(cafe.vibes.map((v) => v.toLowerCase()));

  if (cafe.wifiRating >= 4 && cafe.noiseLevel <= 2 && cafe.hasOutlets) {
    labels.push("studying");
  }
  if (cafe.wifiRating >= 4 && cafe.hasOutlets) {
    labels.push("working");
  }
  if (vibeSet.has("cozy") && cafe.noiseLevel >= 2 && cafe.noiseLevel <= 3) {
    labels.push("dates");
  }
  return labels;
}

/**
 * Applies hard filters, vibe-fit scoring, and deduplicated friend boost (capped at +0.3).
 * Returns ranked matches with explicit "why this cafe" explanations plus dropped cafes with reasons.
 */
export function rankCafes<T extends CafeRecordInput>(
  cafes: T[],
  filters: CleanCafeFilters,
  options?: { strictSeating?: boolean }
): RankCafesResult<T> {
  const ranked: RankedCafeMatch<T>[] = [];
  const dropped: DroppedCafeReason[] = [];

  const wantVibes = Array.from(new Set(filters.vibe ?? []));
  const wantSeating = Array.from(new Set(filters.seating ?? []));
  const noiseMax = filters.noise_max ?? 5;
  const wifiMin = filters.wifi_min ?? 1;
  const strictSeating = Boolean(options?.strictSeating);

  for (const cafe of cafes) {
    if (filters.outlets && !cafe.hasOutlets) {
      dropped.push({
        cafeId: cafe.id,
        name: cafe.name,
        reason: "no outlets",
        detail: "Does not have accessible power outlets.",
      });
      continue;
    }
    if (cafe.noiseLevel > noiseMax) {
      dropped.push({
        cafeId: cafe.id,
        name: cafe.name,
        reason: "too loud",
        detail: `Noise ${cafe.noiseLevel}/5 exceeds max ${noiseMax}/5.`,
      });
      continue;
    }
    if (cafe.wifiRating < wifiMin) {
      dropped.push({
        cafeId: cafe.id,
        name: cafe.name,
        reason: "slow wifi",
        detail: `Wi-Fi ${cafe.wifiRating}/5 is below min ${wifiMin}/5.`,
      });
      continue;
    }

    const cafeVibes = new Set(cafe.vibes.map((v) => v.toLowerCase()));
    const cafeSeating = new Set(cafe.seating.map((s) => s.toLowerCase()));
    const matchedVibes = wantVibes.filter((v) => cafeVibes.has(v));
    const matchedSeating = wantSeating.filter((s) => cafeSeating.has(s));

    if (strictSeating && wantSeating.length > 0 && matchedSeating.length === 0) {
      dropped.push({
        cafeId: cafe.id,
        name: cafe.name,
        reason: "missing seating",
        detail: `Missing requested seating (${wantSeating.join(", ")}).`,
      });
      continue;
    }

    const vibeFit = wantVibes.length > 0 ? matchedVibes.length / wantVibes.length : 0;

    // Deduplicate friends strictly so one friend recommending twice counts once
    const uniqueFriends = Array.from(
      new Set(cafe.friends.map((f) => f.trim()).filter(Boolean))
    );
    const friendBoost = Math.min(0.1 * uniqueFriends.length, 0.3);
    const score = round2(vibeFit + friendBoost);
    const labels = computeLabels(cafe);

    const reasons: string[] = [];
    if (filters.outlets && cafe.hasOutlets) {
      reasons.push("Power outlets available");
    }
    if (filters.wifi_min !== undefined) {
      reasons.push(`Wi-Fi ${cafe.wifiRating}/5 meets min ${wifiMin}/5`);
    } else if (cafe.wifiRating >= 4) {
      reasons.push(`Strong Wi-Fi (${cafe.wifiRating}/5)`);
    }
    if (filters.noise_max !== undefined) {
      reasons.push(`Noise ${cafe.noiseLevel}/5 within max ${noiseMax}/5`);
    } else if (cafe.noiseLevel <= 2) {
      reasons.push(`Quiet room (${cafe.noiseLevel}/5)`);
    }
    if (matchedVibes.length > 0) {
      reasons.push(
        `Matched vibe: ${matchedVibes.join(", ")} (${Math.round(vibeFit * 100)}% fit)`
      );
    } else if (wantVibes.length > 0) {
      reasons.push("Passed hard filters; no requested vibe tag match");
    }
    if (matchedSeating.length > 0) {
      reasons.push(`Has ${matchedSeating.join(", ")} seating`);
    }
    if (uniqueFriends.length > 0) {
      reasons.push(
        `Friend boost +${friendBoost.toFixed(1)} (${uniqueFriends.length} unique ${
          uniqueFriends.length === 1 ? "friend" : "friends"
        })`
      );
    }

    ranked.push({
      cafe,
      score,
      vibeFit: round2(vibeFit),
      friendBoost: round2(friendBoost),
      uniqueFriends,
      matchedVibes,
      matchedSeating,
      labels,
      reasons,
    });
  }

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.cafe.wifiRating !== a.cafe.wifiRating) return b.cafe.wifiRating - a.cafe.wifiRating;
    if (a.cafe.noiseLevel !== b.cafe.noiseLevel) return a.cafe.noiseLevel - b.cafe.noiseLevel;
    return a.cafe.name.localeCompare(b.cafe.name);
  });

  return { ranked, dropped };
}

export function getNoiseLabel(level: number): string {
  if (level <= 1) return "Library quiet";
  if (level === 2) return "Quiet hum";
  if (level === 3) return "Moderate buzz";
  if (level === 4) return "Energetic";
  return "Loud";
}

export function getWifiLabel(rating: number): string {
  if (rating >= 5) return "Fiber fast";
  if (rating === 4) return "Reliable";
  if (rating === 3) return "Usable";
  if (rating === 2) return "Spotty";
  return "Weak";
}

export function getPriceLabel(tier: number): string {
  if (tier <= 1) return "₹";
  if (tier === 2) return "₹₹";
  return "₹₹₹";
}
