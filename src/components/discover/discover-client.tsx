"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Armchair,
  ArrowRight,
  BookOpen,
  Check,
  Coffee,
  Flame,
  Heart,
  Loader2,
  MapPin,
  Plug,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Users,
  VolumeX,
  Wifi,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { MapCafePin } from "@/components/map/cafe-map";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { getCafePhoto } from "@/lib/cafe-photos";
import {
  getNoiseLabel,
  getPriceLabel,
  getWifiLabel,
  type CleanCafeFilters,
  type DroppedCafeReason,
} from "@/lib/cafe-rules";

const CafeMap = dynamic(
  () => import("@/components/map/cafe-map").then((m) => m.CafeMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[520px] items-center justify-center rounded-2xl border border-border bg-surface-muted text-sm text-muted-foreground">
        Loading map...
      </div>
    ),
  }
);

interface CafeRecItem {
  id: string;
  authorName: string;
  authorHandle: string;
  note: string;
  recommendedFor: string[];
  visibility: "FRIENDS" | "PRIVATE";
  isOwn: boolean;
}

interface RankedCafe {
  cafe: {
    id: string;
    slug: string;
    name: string;
    neighborhood: string;
    address: string;
    latitude: number;
    longitude: number;
    wifiRating: number;
    noiseLevel: number;
    hasOutlets: boolean;
    vibes: string[];
    seating: string[];
    priceTier: number;
    hours: string;
    specialty: string;
    summary: string;
    saved: boolean;
    friendRecommendations: CafeRecItem[];
  };
  score: number;
  vibeFit: number;
  friendBoost: number;
  uniqueFriends: string[];
  matchedVibes: string[];
  matchedSeating: string[];
  labels: string[];
  reasons: string[];
}

interface SearchAudit {
  mode: string;
  model: string | null;
  cached: boolean;
  notice?: string;
  rawFilters: Record<string, unknown>;
  cleanFilters: CleanCafeFilters;
  warnings: string[];
  dropped: DroppedCafeReason[];
}

interface CategoryPreset {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  query?: string;
  onlyFriends?: boolean;
}

const CATEGORIES: CategoryPreset[] = [
  { id: "all", label: "All spots", icon: Coffee },
  { id: "studying", label: "Studying", icon: BookOpen, query: "Quiet cozy cafe with fast wifi and outlets for studying" },
  { id: "quiet", label: "Library quiet", icon: VolumeX, query: "Silent library quiet cafe" },
  { id: "wifi", label: "Fast Wi-Fi", icon: Wifi, query: "Fast wifi 5 for video calls and work" },
  { id: "outlets", label: "Outlets", icon: Plug, query: "Cafe with power outlets for laptop" },
  { id: "sofa", label: "Sofas", icon: Armchair, query: "Cozy cafe with sofa seating" },
  { id: "outdoor", label: "Outdoor", icon: Sun, query: "Outdoor terrace garden cafe" },
  { id: "dates", label: "Date spot", icon: Heart, query: "Cozy spot for a date with moderate noise" },
  { id: "friends", label: "Friends’ picks", icon: Users, onlyFriends: true },
  { id: "lively", label: "Buzzy", icon: Flame, query: "Lively energetic cafe for catching up" },
];

export function DiscoverClient() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [neighborhood, setNeighborhood] = useState("all");
  const [onlyFriends, setOnlyFriends] = useState(false);
  const [strictSeating, setStrictSeating] = useState(false);
  const [neighborhoods, setNeighborhoods] = useState<string[]>([]);
  const [ranked, setRanked] = useState<RankedCafe[]>([]);
  const [audit, setAudit] = useState<SearchAudit | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [inspectMatch, setInspectMatch] = useState<RankedCafe | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cafes", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load cafes");
      const data = await res.json();
      setRanked(data.cafes ?? []);
      setNeighborhoods(data.neighborhoods ?? []);
      setAudit(null);
      setSelectedId(null);
    } catch {
      toast.error("Could not load cafes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function runSearch(opts?: {
    overrideQuery?: string;
    overrideFriends?: boolean;
    overrideNeighborhood?: string;
    overrideStrict?: boolean;
    categoryId?: string;
  }) {
    const q = (opts?.overrideQuery ?? query).trim();
    const fOnly = opts?.overrideFriends ?? onlyFriends;
    const nbh = opts?.overrideNeighborhood ?? neighborhood;
    const strict = opts?.overrideStrict ?? strictSeating;

    if (!q && nbh === "all" && !fOnly) {
      setActiveCategory(opts?.categoryId ?? "all");
      await loadAll();
      return;
    }

    setSearching(true);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q || undefined,
          neighborhood: nbh === "all" ? undefined : nbh,
          onlyFriends: fOnly,
          strictSeating: strict,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Search failed");

      setRanked(data.ranked ?? []);
      setAudit({
        mode: data.mode,
        model: data.model ?? null,
        cached: Boolean(data.cached),
        notice: data.notice,
        rawFilters: data.rawFilters ?? {},
        cleanFilters: data.cleanFilters ?? {},
        warnings: data.warnings ?? [],
        dropped: data.dropped ?? [],
      });
      setSelectedId(data.ranked?.[0]?.cafe?.id ?? null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Search failed");
    } finally {
      setSearching(false);
    }
  }

  function handleCategoryClick(cat: CategoryPreset) {
    setActiveCategory(cat.id);
    if (cat.id === "all") {
      setQuery("");
      setOnlyFriends(false);
      setNeighborhood("all");
      setStrictSeating(false);
      void loadAll();
      return;
    }
    if (cat.onlyFriends) {
      setQuery("");
      setOnlyFriends(true);
      void runSearch({ overrideQuery: "", overrideFriends: true, categoryId: cat.id });
      return;
    }
    setOnlyFriends(false);
    setQuery(cat.query ?? "");
    void runSearch({ overrideQuery: cat.query ?? "", overrideFriends: false, categoryId: cat.id });
  }

  async function toggleSave(cafeId: string) {
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cafeId }),
    });
    if (!res.ok) {
      toast.error("Could not update saved state.");
      return;
    }
    const { saved } = await res.json();
    setRanked((prev) =>
      prev.map((m) => (m.cafe.id === cafeId ? { ...m, cafe: { ...m.cafe, saved } } : m))
    );
    toast.success(saved ? "Saved to your list" : "Removed from saved");
  }

  const pins: MapCafePin[] = ranked.map((m) => ({
    id: m.cafe.id,
    slug: m.cafe.slug,
    name: m.cafe.name,
    neighborhood: m.cafe.neighborhood,
    latitude: m.cafe.latitude,
    longitude: m.cafe.longitude,
    wifiRating: m.cafe.wifiRating,
    noiseLevel: m.cafe.noiseLevel,
    hasOutlets: m.cafe.hasOutlets,
    vibes: m.cafe.vibes,
    seating: m.cafe.seating,
    score: m.score,
    uniqueFriendsCount: m.uniqueFriends.length,
    labels: m.labels,
  }));

  const warningCount = audit?.warnings.length ?? 0;

  return (
    <div className="space-y-4">
      {/* Airbnb-style centered rounded Search Pill */}
      <div className="mx-auto max-w-4xl pt-1">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setActiveCategory("custom");
            void runSearch();
          }}
          className="flex flex-col divide-y divide-border rounded-3xl border border-border bg-surface shadow-sm transition-shadow focus-within:shadow-md md:flex-row md:items-center md:divide-x md:divide-y-0 md:rounded-full"
        >
          <div className="flex-1 px-5 py-2.5">
            <label htmlFor="vibe-search" className="block text-[11px] font-semibold text-foreground">
              Vibe &amp; setup
            </label>
            <input
              id="vibe-search"
              aria-label="Describe your cafe vibe"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Quiet cozy sofa, fast wifi, outlets..."
              className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>

          <div className="px-5 py-2.5 md:w-52">
            <label htmlFor="nbh-select" className="block text-[11px] font-semibold text-foreground">
              Where
            </label>
            <select
              id="nbh-select"
              aria-label="Neighborhood filter"
              value={neighborhood}
              onChange={(e) => {
                const v = e.target.value;
                setNeighborhood(v);
                void runSearch({ overrideNeighborhood: v });
              }}
              className="w-full bg-transparent text-sm text-muted-foreground focus:outline-none cursor-pointer"
            >
              <option value="all">Anywhere in Mumbai</option>
              {neighborhoods.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 px-4 py-2.5 md:pl-5 md:pr-2">
            <button
              type="button"
              onClick={() => {
                const next = !onlyFriends;
                setOnlyFriends(next);
                void runSearch({ overrideFriends: next });
              }}
              className="text-left cursor-pointer"
            >
              <span className="block text-[11px] font-semibold text-foreground">Who</span>
              <span
                className={`block text-sm ${
                  onlyFriends ? "font-medium text-accent" : "text-muted-foreground"
                }`}
              >
                {onlyFriends ? "Friends’ picks" : "Any picks"}
              </span>
            </button>

            <button
              type="submit"
              disabled={searching}
              aria-label="Match cafes"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
            >
              {searching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" strokeWidth={2.2} />
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Airbnb-style Horizontal Icon Filter Strip + "How matched" Drawer Button */}
      <div className="flex items-center gap-3 border-b border-border pb-0">
        <div className="no-scrollbar flex flex-1 items-center gap-6 overflow-x-auto pb-0 pt-2">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat)}
                className={`group flex shrink-0 flex-col items-center gap-1.5 border-b-2 pb-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-foreground text-foreground font-semibold"
                    : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${
                    active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
                  }`}
                  strokeWidth={active ? 2 : 1.6}
                />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="mb-2 inline-flex shrink-0 items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-xs transition-shadow hover:shadow-sm cursor-pointer"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.9} />
          <span>{audit ? "How matched" : "Filters"}</span>
          {warningCount > 0 ? (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-amber px-1 text-[10px] font-bold text-white">
              {warningCount}
            </span>
          ) : null}
        </button>
      </div>

      {/* Results count & subtle reset bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p>
          <span className="font-semibold text-foreground">{ranked.length} cafes</span> in Mumbai
          {audit?.dropped?.length ? (
            <span>
              {" "}
              ·{" "}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="underline hover:text-foreground cursor-pointer"
              >
                {audit.dropped.length} filtered out
              </button>
            </span>
          ) : null}
          {audit ? (
            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
              <ShieldCheck className="h-3 w-3" />
              {audit.mode === "openai" ? "OpenAI validated" : "Local validated"}
              {audit.cached ? " · cached" : ""}
            </span>
          ) : null}
        </p>

        {audit || neighborhood !== "all" || onlyFriends || strictSeating ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveCategory("all");
              setNeighborhood("all");
              setOnlyFriends(false);
              setStrictSeating(false);
              void loadAll();
            }}
            className="font-medium text-foreground underline hover:text-accent cursor-pointer"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      {/* Airbnb Split View: Photo Card Grid (left) + Full-Height Sticky Map (right) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="space-y-2.5">
                  <div className="aspect-[4/3] w-full animate-pulse rounded-2xl bg-surface-muted" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-surface-muted" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-surface-muted" />
                </div>
              ))}
            </div>
          ) : ranked.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface-muted/40 px-6 py-20 text-center">
              <Coffee className="h-8 w-8 text-muted-foreground" strokeWidth={1.5} />
              <p className="mt-3 text-base font-semibold text-foreground">No cafes match those filters</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Try relaxing noise, Wi-Fi, or strict seating — or inspect which spots were dropped in the filter trace.
              </p>
              <div className="mt-5 flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setDrawerOpen(true)}
                >
                  See why cafes dropped
                </Button>
                <Button
                  onClick={() => {
                    setQuery("");
                    setActiveCategory("all");
                    setNeighborhood("all");
                    setOnlyFriends(false);
                    setStrictSeating(false);
                    void loadAll();
                  }}
                >
                  Show all cafes
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2">
              {ranked.map((match) => {
                const c = match.cafe;
                const photo = getCafePhoto(c.slug, c.vibes, c.seating);
                const isSelected = c.id === selectedId;
                const friendRec = c.friendRecommendations.find(
                  (r) => !r.isOwn && r.visibility === "FRIENDS"
                );
                const topLabel =
                  match.uniqueFriends.length > 0
                    ? `Friend pick · ${match.uniqueFriends.length}`
                    : match.labels[0]
                      ? `Best for ${match.labels[0]}`
                      : null;

                return (
                  <article
                    key={c.id}
                    onMouseEnter={() => setSelectedId(c.id)}
                    className="group flex flex-col"
                  >
                    {/* 4:3 Rounded Photo Container */}
                    <div className="relative overflow-hidden rounded-2xl bg-surface-muted">
                      <Link href={`/cafes/${c.slug}`} className="block aspect-[4/3] overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo}
                          alt={c.name}
                          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                            isSelected ? "ring-2 ring-inset ring-accent" : ""
                          }`}
                        />
                      </Link>

                      {topLabel ? (
                        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-sm backdrop-blur-sm">
                          {match.uniqueFriends.length > 0 ? (
                            <span className="inline-flex items-center gap-1">
                              <Sparkles className="h-3 w-3 text-accent" strokeWidth={2} />
                              {topLabel}
                            </span>
                          ) : (
                            topLabel
                          )}
                        </span>
                      ) : null}

                      <button
                        type="button"
                        aria-label={c.saved ? `Unsave ${c.name}` : `Save ${c.name}`}
                        onClick={() => void toggleSave(c.id)}
                        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-sm transition-transform hover:scale-110 cursor-pointer"
                      >
                        <Heart
                          className={`h-4 w-4 ${c.saved ? "fill-[#e11d48] text-[#e11d48]" : "text-white"}`}
                          strokeWidth={2}
                        />
                      </button>
                    </div>

                    {/* Clean Airbnb-style metadata below photo */}
                    <div className="mt-2.5 flex items-start justify-between gap-2">
                      <Link
                        href={`/cafes/${c.slug}`}
                        className="truncate text-[15px] font-semibold text-foreground hover:underline"
                      >
                        {c.name}
                      </Link>
                      <span className="shrink-0 font-mono text-xs font-medium text-foreground">
                        ★ {match.score > 0 ? match.score.toFixed(1) : `${c.wifiRating}.0`}
                      </span>
                    </div>

                    <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {c.neighborhood} · {getPriceLabel(c.priceTier)}
                      </span>
                    </p>

                    <p className="mt-0.5 text-[13px] text-muted-foreground">
                      {getWifiLabel(c.wifiRating)} Wi-Fi · {getNoiseLabel(c.noiseLevel)}
                      {c.hasOutlets ? " · Outlets" : " · No outlets"}
                    </p>

                    {friendRec ? (
                      <p className="mt-1.5 line-clamp-1 text-xs text-foreground">
                        <span className="font-semibold text-accent">@{friendRec.authorHandle}:</span>{" "}
                        “{friendRec.note}”
                      </p>
                    ) : null}

                    <div className="mt-2 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setInspectMatch(match)}
                        className="text-xs font-medium text-muted-foreground underline decoration-border underline-offset-2 hover:text-accent hover:decoration-accent cursor-pointer"
                      >
                        Why it matched
                      </button>
                      <Link
                        href={`/cafes/${c.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:text-accent"
                      >
                        View <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Full-Height Sticky Mumbai Map (Airbnb Right Column) */}
        <div className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-[88px]">
            <CafeMap
              cafes={pins}
              selectedId={selectedId}
              onSelect={(id) => setSelectedId(id)}
              heightClass="h-[calc(100vh-116px)] min-h-[540px]"
            />
          </div>
        </div>
      </div>

      {/* Slide-over Drawer: "How matched" Filter Trace + Strict Controls */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/35 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <h2 className="text-base font-semibold">Filters &amp; match trace</h2>
                <p className="text-xs text-muted-foreground">
                  Every query passes <code className="font-mono">cleanFilters()</code> before ranking
                </p>
              </div>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setDrawerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Toggle controls */}
              <div className="space-y-3">
                <label className="flex items-center justify-between rounded-xl border border-border p-3.5 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium">Friends’ picks only</p>
                    <p className="text-xs text-muted-foreground">
                      Show cafes recommended by accepted friends
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={onlyFriends}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setOnlyFriends(next);
                      void runSearch({ overrideFriends: next });
                    }}
                    className="h-4 w-4 accent-[#1f5143]"
                  />
                </label>

                <label className="flex items-center justify-between rounded-xl border border-border p-3.5 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium">Strict seating match</p>
                    <p className="text-xs text-muted-foreground">
                      Drop cafes missing requested seating (e.g. sofa, outdoor)
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={strictSeating}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setStrictSeating(next);
                      void runSearch({ overrideStrict: next });
                    }}
                    className="h-4 w-4 accent-[#1f5143]"
                  />
                </label>
              </div>

              {audit ? (
                <>
                  <div className="space-y-3 border-t border-border pt-4">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-accent" />
                      <h3 className="text-sm font-semibold">Validated filter trace</h3>
                      <Badge variant="accent">
                        {audit.mode === "openai" ? "OpenAI" : "Local parser"}
                      </Badge>
                    </div>

                    {audit.warnings.length > 0 ? (
                      <div className="rounded-xl border border-amber-border bg-amber-soft p-3 text-xs text-amber">
                        <p className="flex items-center gap-1.5 font-semibold">
                          <AlertTriangle className="h-3.5 w-3.5" /> Dropped bad model output
                        </p>
                        <ul className="mt-1.5 space-y-1 font-mono text-[11px] text-foreground">
                          {audit.warnings.map((w, i) => (
                            <li key={`${w}-${i}`}>• {w}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    <div>
                      <p className="mb-1 text-[11px] font-medium text-muted-foreground">
                        Cleaned filters applied
                      </p>
                      <pre className="overflow-x-auto rounded-xl border border-accent/25 bg-accent-soft/60 p-3 font-mono text-[11px] text-foreground">
                        {JSON.stringify(audit.cleanFilters, null, 2)}
                      </pre>
                    </div>

                    <div>
                      <p className="mb-1 text-[11px] font-medium text-muted-foreground">
                        Raw extracted JSON
                      </p>
                      <pre className="overflow-x-auto rounded-xl border border-border bg-surface-muted/70 p-3 font-mono text-[11px] text-muted-foreground">
                        {JSON.stringify(audit.rawFilters, null, 2)}
                      </pre>
                    </div>
                  </div>

                  {audit.dropped.length > 0 ? (
                    <div className="space-y-2 border-t border-border pt-4">
                      <h3 className="text-sm font-semibold">
                        Filtered out ({audit.dropped.length})
                      </h3>
                      <div className="space-y-2">
                        {audit.dropped.map((d) => (
                          <div
                            key={d.cafeId}
                            className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted/40 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">{d.name}</p>
                              <p className="text-[11px] text-muted-foreground">{d.detail}</p>
                            </div>
                            <Badge variant="amber">{d.reason}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                  Search a vibe or tap a category pill to inspect the raw-to-validated filter trace here.
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-border px-6 py-4">
              <Link
                href="/validator"
                className="text-xs font-medium text-accent hover:underline"
              >
                Open Filter Validator Lab
              </Link>
              <Button onClick={() => setDrawerOpen(false)}>Done</Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Compact "Why it matched" modal for individual cafe cards */}
      {inspectMatch ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/35 backdrop-blur-[1px]"
            onClick={() => setInspectMatch(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-accent">Why this cafe matched</p>
                <h2 className="mt-0.5 text-lg font-semibold">{inspectMatch.cafe.name}</h2>
                <p className="text-xs text-muted-foreground">{inspectMatch.cafe.neighborhood}</p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setInspectMatch(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ul className="mt-4 space-y-2 text-sm text-foreground">
              {inspectMatch.reasons.map((r) => (
                <li key={r} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={2.2} />
                  <span>{r}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex justify-between rounded-xl bg-surface-muted p-3 font-mono text-xs">
              <span>Vibe fit: {inspectMatch.vibeFit.toFixed(2)}</span>
              <span>Friend boost: +{inspectMatch.friendBoost.toFixed(2)}</span>
              <span className="font-semibold text-foreground">
                Total: {inspectMatch.score.toFixed(2)}
              </span>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setInspectMatch(null)}>
                Close
              </Button>
              <Link
                href={`/cafes/${inspectMatch.cafe.slug}`}
                className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
              >
                Open cafe
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
