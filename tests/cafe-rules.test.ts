import { describe, expect, it } from "vitest";
import {
  cleanFilters,
  computeLabels,
  rankCafes,
  type CafeRecordInput,
} from "@/lib/cafe-rules";

const LAB4_CAFES: CafeRecordInput[] = [
  {
    id: "a",
    name: "A",
    wifiRating: 4,
    noiseLevel: 2,
    hasOutlets: true,
    vibes: ["cozy", "quiet"],
    seating: ["sofa"],
    friends: ["ann", "ann", "bo"],
  },
  {
    id: "b",
    name: "B",
    wifiRating: 5,
    noiseLevel: 4,
    hasOutlets: true,
    vibes: ["lively"],
    seating: ["bar"],
    friends: [],
  },
  {
    id: "c",
    name: "C",
    wifiRating: 3,
    noiseLevel: 1,
    hasOutlets: false,
    vibes: ["quiet"],
    seating: ["outdoor"],
    friends: ["ann"],
  },
];

describe("Lab 4 — cleanFilters()", () => {
  it("matches exact Lab 4 adversarial payload sanitization", () => {
    const raw = {
      noise_max: 9,
      wifi_min: "fast",
      outlets: true,
      vibe: ["cozy", "vibes", "quiet"],
      seating: ["sofa"],
      budget: 5,
    };
    const { filters, warnings, droppedKeys, clippedKeys } = cleanFilters(raw);

    expect(filters).toEqual({
      noise_max: 5,
      outlets: true,
      vibe: ["cozy", "quiet"],
      seating: ["sofa"],
    });
    expect(warnings).toHaveLength(4);
    expect(warnings).toContain("clipped: noise_max");
    expect(warnings).toContain("bad type: wifi_min");
    expect(warnings).toContain("unknown vibe: vibes");
    expect(warnings).toContain("unknown key: budget");
    expect(droppedKeys).toEqual(["wifi_min", "budget"]);
    expect(clippedKeys).toEqual(["noise_max"]);
  });

  it("rejects booleans disguised as integer ratings", () => {
    expect(cleanFilters({ noise_max: true }).filters).toEqual({});
    expect(cleanFilters({ wifi_min: false }).filters).toEqual({});
    expect(cleanFilters({ noise_max: true }).warnings).toContain("bad type: noise_max");
  });

  it("clips values below 1 up to 1 and rejects floats/strings", () => {
    const res = cleanFilters({ wifi_min: 0, noise_max: 2.5, outlets: "yes" });
    expect(res.filters).toEqual({ wifi_min: 1 });
    expect(res.warnings).toContain("clipped: wifi_min");
    expect(res.warnings).toContain("bad type: noise_max");
    expect(res.warnings).toContain("bad type: outlets");
  });

  it("deduplicates valid vibes and seating case-insensitively", () => {
    const res = cleanFilters({ vibe: ["Cozy", "cozy", "QUIET"], seating: ["Sofa", "bad"] });
    expect(res.filters).toEqual({ vibe: ["cozy", "quiet"], seating: ["sofa"] });
    expect(res.warnings).toEqual(["unknown seating: bad"]);
  });

  it("rejects non-object root payloads safely", () => {
    expect(cleanFilters(null).filters).toEqual({});
    expect(cleanFilters(["cozy"]).filters).toEqual({});
    expect(cleanFilters("DROP TABLE").filters).toEqual({});
  });
});

describe("Lab 4 — computeLabels()", () => {
  it("labels studying, working, and dates accurately", () => {
    expect(computeLabels(LAB4_CAFES[0])).toEqual(["studying", "working", "dates"]);
    expect(computeLabels(LAB4_CAFES[1])).toEqual(["working"]);
    expect(computeLabels(LAB4_CAFES[2])).toEqual([]);
  });

  it("does not label dates when noise is 1 or >= 4", () => {
    expect(
      computeLabels({ wifiRating: 4, noiseLevel: 1, hasOutlets: true, vibes: ["cozy"] })
    ).toEqual(["studying", "working"]);
    expect(
      computeLabels({ wifiRating: 4, noiseLevel: 4, hasOutlets: true, vibes: ["cozy"] })
    ).toEqual(["working"]);
  });
});

describe("Lab 4 — rankCafes()", () => {
  it("matches exact Lab 4 ranking, friend deduplication, and dropped reasons", () => {
    const { filters } = cleanFilters({
      noise_max: 9,
      wifi_min: "fast",
      outlets: true,
      vibe: ["cozy", "vibes", "quiet"],
      seating: ["sofa"],
      budget: 5,
    });
    const { ranked, dropped } = rankCafes(LAB4_CAFES, filters);

    expect(ranked.map((r) => [r.score, r.cafe.name])).toEqual([
      [1.2, "A"],
      [0, "B"],
    ]);
    // Ann recommended A twice — still counts once (ann + bo = +0.2)
    expect(ranked[0].uniqueFriends).toEqual(["ann", "bo"]);
    expect(ranked[0].friendBoost).toBe(0.2);
    expect(dropped).toHaveLength(1);
    expect(dropped[0].name).toBe("C");
    expect(dropped[0].reason).toBe("no outlets");
  });

  it("caps friend boost at +0.3 even with 5 distinct friends", () => {
    const cafe: CafeRecordInput = {
      id: "x",
      name: "Popular",
      wifiRating: 4,
      noiseLevel: 2,
      hasOutlets: true,
      vibes: ["quiet"],
      seating: ["table"],
      friends: ["f1", "f2", "f3", "f4", "f5"],
    };
    const { ranked } = rankCafes([cafe], {});
    expect(ranked[0].friendBoost).toBe(0.3);
    expect(ranked[0].score).toBe(0.3);
  });

  it("reports too loud and slow wifi drop reasons accurately", () => {
    const { dropped } = rankCafes(LAB4_CAFES, { noise_max: 2, wifi_min: 4 });
    expect(dropped.find((d) => d.name === "B")?.reason).toBe("too loud");
    expect(dropped.find((d) => d.name === "C")?.reason).toBe("slow wifi");
  });

  it("supports strict seating filtering when enabled", () => {
    const { ranked, dropped } = rankCafes(LAB4_CAFES, { seating: ["sofa"] }, { strictSeating: true });
    expect(ranked.map((r) => r.cafe.name)).toEqual(["A"]);
    expect(dropped.map((d) => d.reason)).toEqual(["missing seating", "missing seating"]);
  });
});
