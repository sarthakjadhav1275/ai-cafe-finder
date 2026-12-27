"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  Check,
  Loader2,
  MapPin,
  Plug,
  Search,
  ShieldCheck,
  Users,
  Volume2,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import type { MapCafePin } from "@/components/map/cafe-map";
import { Button } from "@/components/ui/button";
import { Badge, Card, Input } from "@/components/ui/primitives";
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
      <div className="flex h-[440px] items-center justify-center rounded-xl border border-border bg-surface-muted text-sm text-muted-foreground">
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

const EXAMPLE_QUERIES = [
  "Quiet cozy cafe with sofa seating, fast wifi and outlets for studying",
  "Minimal workspace with strong wifi and power outlets",
  "Lively outdoor cafe for catching up with friends",
  "Silent library vibe for deep reading, no outlets needed",
];

export function DiscoverClient() {
  const [query, setQuery] = useState("");
  const [neighborhood, setNeighborhood] = useState("all");
  const [onlyFriends, setOnlyFriends] = useState(false);
  const [strictSeating, setStrictSeating] = useState(false);
  const [neighborhoods, setNeighborhoods] = useState<string[]>([]);
  const [ranked, setRanked] = useState<RankedCafe[]>([]);
  const [audit, setAudit] = useState<SearchAudit | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [showDropped, setShowDropped] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cafes", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load cafes");
      const data = await res.json();
      setRanked(data.cafes ?? []);
      setNeighborhoods(data.neighborhoods ?? []);
      setAudit(null);
      setSelectedId(data.cafes?.[0]?.cafe?.id ?? null);
    } catch {
      toast.error("Could not load cafes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function runSearch(overrideQuery?: string) {
    const q = (overrideQuery ?? query).trim();
    if (!q && neighborhood === "all" && !onlyFriends) {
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
          neighborhood: neighborhood === "all" ? undefined : neighborhood,
          onlyFriends,
          strictSeating,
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
    score: m.score,
    uniqueFriendsCount: m.uniqueFriends.length,
    labels: m.labels,
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Discover cafes</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Describe your vibe and setup in plain English. Every extracted filter is validated before querying.
          </p>
        </div>
        <div className="font-mono text-xs tabular-nums text-muted-foreground">
          {ranked.length} shown
          {audit?.dropped?.length ? ` · ${audit.dropped.length} dropped` : ""}
        </div>
      </div>

      {/* Search bar + controls */}
      <Card className="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch();
          }}
          className="flex flex-col gap-3 lg:flex-row lg:items-center"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"
              strokeWidth={1.7}
            />
            <Input
              aria-label="Describe your cafe vibe"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Try "quiet cozy cafe with sofa seating, fast wifi and outlets"'
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Neighborhood filter"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              className="h-9 rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-accent focus:outline-none"
            >
              <option value="all">All neighborhoods</option>
              {neighborhoods.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyFriends((v) => !v)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                onlyFriends
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="h-3.5 w-3.5" strokeWidth={1.7} />
              Friends’ picks
            </button>

            <button
              type="button"
              onClick={() => setStrictSeating((v) => !v)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                strictSeating
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground"
              }`}
            >
              Strict seating
            </button>

            <Button type="submit" disabled={searching}>
              {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Match cafes
            </Button>

            {audit ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setNeighborhood("all");
                  setOnlyFriends(false);
                  setStrictSeating(false);
                  void loadAll();
                }}
              >
                Reset
              </Button>
            ) : null}
          </div>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] text-muted-foreground">Try:</span>
          {EXAMPLE_QUERIES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setQuery(ex);
                void runSearch(ex);
              }}
              className="rounded-md border border-border bg-surface-muted/70 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground cursor-pointer"
            >
              {ex}
            </button>
          ))}
        </div>
      </Card>

      {/* Validated Filter Audit Panel */}
      {audit ? (
        <Card className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent" strokeWidth={1.8} />
              <span className="text-sm font-semibold">Validated filter trace</span>
              <Badge variant="accent">
                {audit.mode === "openai"
                  ? `OpenAI (${audit.model ?? "gpt-4o-mini"})`
                  : audit.mode === "manual-validator"
                    ? "Manual JSON"
                    : "Local rule parser"}
              </Badge>
              {audit.cached ? <Badge variant="outline">cached</Badge> : null}
            </div>
            {audit.dropped.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowDropped((v) => !v)}
                className="text-xs font-medium text-amber hover:underline cursor-pointer"
              >
                {showDropped ? "Hide" : "Show"} {audit.dropped.length} dropped cafes
              </button>
            ) : null}
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div>
              <p className="mb-1 text-[11px] font-medium text-muted-foreground">Raw extracted filters</p>
              <pre className="overflow-x-auto rounded-lg border border-border bg-surface-muted/70 p-2.5 font-mono text-[11px] text-foreground">
                {JSON.stringify(audit.rawFilters, null, 2)}
              </pre>
            </div>
            <div>
              <p className="mb-1 text-[11px] font-medium text-muted-foreground">
                Cleaned filters applied to query
              </p>
              <pre className="overflow-x-auto rounded-lg border border-accent/25 bg-accent-soft/60 p-2.5 font-mono text-[11px] text-foreground">
                {JSON.stringify(audit.cleanFilters, null, 2)}
              </pre>
            </div>
          </div>

          {audit.warnings.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-border bg-amber-soft px-3 py-2 text-xs text-amber">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span className="font-medium">Validator warnings:</span>
              {audit.warnings.map((w, i) => (
                <code key={`${w}-${i}`} className="rounded bg-surface px-1.5 py-0.5 text-[11px] text-foreground">
                  {w}
                </code>
              ))}
            </div>
          ) : null}

          {audit.notice ? (
            <p className="mt-2 text-xs text-muted-foreground">{audit.notice}</p>
          ) : null}

          {showDropped && audit.dropped.length > 0 ? (
            <div className="mt-3 grid gap-2 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-3">
              {audit.dropped.map((d) => (
                <div
                  key={d.cafeId}
                  className="flex items-start justify-between gap-2 rounded-lg border border-border bg-surface-muted/50 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-medium text-foreground">{d.name}</p>
                    <p className="text-[11px] text-muted-foreground">{d.detail}</p>
                  </div>
                  <Badge variant="amber">{d.reason}</Badge>
                </div>
              ))}
            </div>
          ) : null}
        </Card>
      ) : null}

      {/* Map + Results split */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <div className="lg:sticky lg:top-5">
            <CafeMap
              cafes={pins}
              selectedId={selectedId}
              onSelect={(id) => setSelectedId(id)}
              heightClass="h-[520px]"
            />
          </div>
        </div>

        <div className="space-y-3 lg:col-span-6">
          {loading ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              Loading Mumbai cafes...
            </Card>
          ) : ranked.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-sm font-semibold">No cafes passed all hard filters</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try relaxing noise, Wi-Fi, or strict seating filters, or inspect the dropped cafes above.
              </p>
            </Card>
          ) : (
            ranked.map((match) => {
              const c = match.cafe;
              const isSelected = c.id === selectedId;
              const friendRecs = c.friendRecommendations.filter(
                (r) => !r.isOwn && r.visibility === "FRIENDS"
              );

              return (
                <Card
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`cursor-pointer p-4 transition-colors ${
                    isSelected ? "border-accent ring-1 ring-accent/25" : "hover:border-foreground/25"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/cafes/${c.slug}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-base font-semibold text-foreground hover:text-accent hover:underline"
                        >
                          {c.name}
                        </Link>
                        <span className="font-mono text-xs text-muted-foreground">
                          {getPriceLabel(c.priceTier)}
                        </span>
                      </div>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" /> {c.neighborhood} · {c.hours}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="rounded-lg border border-border bg-surface-muted/70 px-2.5 py-1 text-right">
                        <p className="font-mono text-sm font-semibold tabular-nums text-foreground">
                          {match.score.toFixed(2)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">score</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={c.saved ? "Unsave cafe" : "Save cafe"}
                        onClick={(e) => {
                          e.stopPropagation();
                          void toggleSave(c.id);
                        }}
                      >
                        <Bookmark
                          className={`h-4 w-4 ${c.saved ? "fill-accent text-accent" : ""}`}
                          strokeWidth={1.7}
                        />
                      </Button>
                    </div>
                  </div>

                  {/* Specs row */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-xs tabular-nums text-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Wifi className="h-3.5 w-3.5 text-muted-foreground" />
                      {c.wifiRating}/5 {getWifiLabel(c.wifiRating)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Volume2 className="h-3.5 w-3.5 text-muted-foreground" />
                      {c.noiseLevel}/5 {getNoiseLabel(c.noiseLevel)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        c.hasOutlets ? "text-accent" : "text-muted-foreground"
                      }`}
                    >
                      <Plug className="h-3.5 w-3.5" />
                      {c.hasOutlets ? "Outlets" : "No outlets"}
                    </span>
                  </div>

                  {/* Use-case labels + vibes */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {match.labels.map((label) => (
                      <Badge key={label} variant="accent">
                        Best for {label}
                      </Badge>
                    ))}
                    {c.vibes.map((v) => (
                      <Badge key={v} variant="neutral">
                        {v}
                      </Badge>
                    ))}
                    {c.seating.map((s) => (
                      <Badge key={s} variant="outline">
                        {s}
                      </Badge>
                    ))}
                  </div>

                  {/* "Why this cafe" panel */}
                  <div className="mt-3 rounded-lg border border-border bg-surface-muted/50 p-3">
                    <p className="text-[11px] font-semibold text-foreground">Why this cafe</p>
                    <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                      {match.reasons.slice(0, 4).map((reason) => (
                        <li key={reason} className="flex items-start gap-1.5">
                          <Check className="mt-0.5 h-3 w-3 shrink-0 text-accent" strokeWidth={2.2} />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>

                    {friendRecs.length > 0 ? (
                      <div className="mt-2.5 border-t border-border pt-2 space-y-1.5">
                        {friendRecs.map((rec) => (
                          <p key={rec.id} className="text-xs text-foreground">
                            <span className="font-semibold text-accent">@{rec.authorHandle}:</span>{" "}
                            “{rec.note}”
                          </p>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="truncate text-muted-foreground">{c.specialty}</span>
                    <Link
                      href={`/cafes/${c.slug}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex shrink-0 items-center gap-1 font-medium text-accent hover:underline"
                    >
                      Details <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
