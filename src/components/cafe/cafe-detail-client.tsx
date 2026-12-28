"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Clock,
  Heart,
  Lock,
  MapPin,
  Plug,
  Trash2,
  Users,
  Volume2,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge, Card, Label, Textarea } from "@/components/ui/primitives";
import { getCafeGallery } from "@/lib/cafe-photos";
import { getNoiseLabel, getPriceLabel, getWifiLabel } from "@/lib/cafe-rules";

const CafeMap = dynamic(
  () => import("@/components/map/cafe-map").then((m) => m.CafeMap),
  { ssr: false }
);

interface CafeDetailMatch {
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
    friendRecommendations: Array<{
      id: string;
      authorName: string;
      authorHandle: string;
      note: string;
      recommendedFor: string[];
      visibility: "FRIENDS" | "PRIVATE";
      isOwn: boolean;
    }>;
  };
  labels: string[];
  uniqueFriends: string[];
  friendBoost: number;
  score: number;
}

export function CafeDetailClient({ idOrSlug }: { idOrSlug: string }) {
  const [match, setMatch] = useState<CafeDetailMatch | null>(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [visibility, setVisibility] = useState<"FRIENDS" | "PRIVATE">("FRIENDS");
  const [selectedFor, setSelectedFor] = useState<string[]>(["studying"]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/cafes/${encodeURIComponent(idOrSlug)}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Cafe not found");
      const data = await res.json();
      setMatch(data.match);
      const own = data.match?.cafe?.friendRecommendations?.find(
        (r: { isOwn: boolean }) => r.isOwn
      );
      if (own) {
        setNote(own.note);
        setVisibility(own.visibility);
        setSelectedFor(own.recommendedFor ?? []);
      }
    } catch {
      toast.error("Could not load cafe details.");
    } finally {
      setLoading(false);
    }
  }, [idOrSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleSave() {
    if (!match) return;
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cafeId: match.cafe.id }),
    });
    if (!res.ok) return;
    const { saved } = await res.json();
    setMatch((m) => (m ? { ...m, cafe: { ...m.cafe, saved } } : m));
    toast.success(saved ? "Saved to your list" : "Removed from saved");
  }

  async function submitRec(e: React.FormEvent) {
    e.preventDefault();
    if (!match) return;
    setSaving(true);
    try {
      const res = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cafeId: match.cafe.id,
          note,
          recommendedFor: selectedFor,
          visibility,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Failed to save pick");
      toast.success("Recommendation saved (counts once per cafe)");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save pick");
    } finally {
      setSaving(false);
    }
  }

  async function deleteRec(recId: string) {
    const res = await fetch(`/api/recommendations/${recId}`, { method: "DELETE" });
    if (res.ok) {
      setNote("");
      toast.success("Recommendation removed");
      await load();
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-72 animate-pulse rounded-2xl bg-surface-muted" />
        <div className="h-40 animate-pulse rounded-2xl bg-surface-muted" />
      </div>
    );
  }
  if (!match) {
    return (
      <Card className="p-10 text-center">
        <p className="text-sm font-semibold">Cafe not found</p>
        <Link href="/discover" className="mt-2 inline-block text-xs text-accent hover:underline">
          Back to explore
        </Link>
      </Card>
    );
  }

  const c = match.cafe;
  const gallery = getCafeGallery(c.slug, c.vibes, c.seating);
  const ownRec = c.friendRecommendations.find((r) => r.isOwn);

  return (
    <div className="space-y-6">
      {/* Top title & actions bar (Airbnb listing header) */}
      <div>
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to explore
        </Link>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{c.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {c.address}
              </span>
              <span>· {getPriceLabel(c.priceTier)}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {c.hours}
              </span>
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={toggleSave}
            className="rounded-full px-4"
          >
            <Heart
              className={`h-4 w-4 ${c.saved ? "fill-[#e11d48] text-[#e11d48]" : ""}`}
              strokeWidth={1.9}
            />
            {c.saved ? "Saved" : "Save"}
          </Button>
        </div>
      </div>

      {/* Airbnb 3-photo rounded gallery mosaic */}
      <div className="grid gap-2.5 overflow-hidden rounded-2xl md:h-[340px] md:grid-cols-12">
        <div className="min-h-0 overflow-hidden bg-surface-muted md:col-span-7 md:h-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={gallery[0]}
            alt={c.name}
            className="h-64 w-full object-cover md:h-full"
          />
        </div>
        <div className="hidden min-h-0 gap-2.5 md:col-span-5 md:grid md:h-full md:grid-rows-2">
          <div className="min-h-0 overflow-hidden bg-surface-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={gallery[1]} alt={`${c.name} interior`} className="h-full w-full object-cover" />
          </div>
          <div className="min-h-0 overflow-hidden bg-surface-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={gallery[2]} alt={`${c.name} vibe`} className="h-full w-full object-cover" />
          </div>
        </div>
      </div>

      {/* Content + Sticky Recommend card */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="border-b border-border pb-6">
            <div className="flex flex-wrap gap-1.5">
              {match.labels.map((l) => (
                <Badge key={l} variant="accent">
                  Best for {l}
                </Badge>
              ))}
              {c.vibes.map((v) => (
                <Badge key={v} variant="neutral">
                  {v}
                </Badge>
              ))}
              {c.seating.map((s) => (
                <Badge key={s} variant="outline">
                  {s} seating
                </Badge>
              ))}
            </div>
            <p className="mt-4 text-[15px] leading-relaxed text-foreground">{c.summary}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Signature order: <span className="font-medium text-foreground">{c.specialty}</span>
            </p>
          </div>

          {/* Setup highlights */}
          <div className="border-b border-border pb-6">
            <h2 className="text-lg font-semibold">Work &amp; study setup</h2>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-border bg-surface-muted/50 p-4">
                <Wifi className="h-5 w-5 text-accent" strokeWidth={1.7} />
                <p className="mt-2 text-base font-semibold">{getWifiLabel(c.wifiRating)}</p>
                <p className="font-mono text-xs text-muted-foreground">Wi-Fi {c.wifiRating}/5</p>
              </div>
              <div className="rounded-2xl border border-border bg-surface-muted/50 p-4">
                <Volume2 className="h-5 w-5 text-accent" strokeWidth={1.7} />
                <p className="mt-2 text-base font-semibold">{getNoiseLabel(c.noiseLevel)}</p>
                <p className="font-mono text-xs text-muted-foreground">Noise {c.noiseLevel}/5</p>
              </div>
              <div className="rounded-2xl border border-border bg-surface-muted/50 p-4">
                <Plug className="h-5 w-5 text-accent" strokeWidth={1.7} />
                <p className="mt-2 text-base font-semibold">
                  {c.hasOutlets ? "Outlets" : "Unplugged"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {c.hasOutlets ? "Power at seats" : "No wall outlets"}
                </p>
              </div>
            </div>
          </div>

          {/* Friend picks */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-lg font-semibold">
                <Users className="h-5 w-5 text-accent" strokeWidth={1.7} />
                Friends’ picks
              </h2>
              <Badge variant="outline">
                +{match.friendBoost.toFixed(1)} boost ({match.uniqueFriends.length} unique)
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Only accepted friends can see FRIENDS-scoped picks. Private notes stay visible only to you.
            </p>

            <div className="mt-4 space-y-3">
              {c.friendRecommendations.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
                  No friend recommendations visible for this cafe yet.
                </p>
              ) : (
                c.friendRecommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-2xl border border-border bg-surface-muted/40 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-foreground">{rec.authorName}</span>
                        <span className="font-mono text-xs text-muted-foreground">
                          @{rec.authorHandle}
                        </span>
                        {rec.visibility === "PRIVATE" ? (
                          <Badge variant="amber">
                            <Lock className="h-3 w-3" /> Private
                          </Badge>
                        ) : null}
                        {rec.isOwn ? <Badge variant="outline">You</Badge> : null}
                      </div>
                      {rec.isOwn ? (
                        <Button variant="ghost" size="icon" onClick={() => deleteRec(rec.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-foreground">“{rec.note}”</p>
                    {rec.recommendedFor.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {rec.recommendedFor.map((tag) => (
                          <Badge key={tag} variant="accent">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Location map */}
          <div className="border-t border-border pt-6">
            <h2 className="mb-3 text-lg font-semibold">Where you’ll go</h2>
            <CafeMap
              cafes={[
                {
                  id: c.id,
                  slug: c.slug,
                  name: c.name,
                  neighborhood: c.neighborhood,
                  latitude: c.latitude,
                  longitude: c.longitude,
                  wifiRating: c.wifiRating,
                  noiseLevel: c.noiseLevel,
                  hasOutlets: c.hasOutlets,
                  vibes: c.vibes,
                  seating: c.seating,
                  score: match.score,
                  uniqueFriendsCount: match.uniqueFriends.length,
                  labels: match.labels,
                },
              ]}
              selectedId={c.id}
              heightClass="h-[280px]"
            />
          </div>
        </div>

        {/* Sticky Airbnb-style action card */}
        <div className="lg:col-span-5">
          <div className="sticky top-[92px] rounded-2xl border border-border bg-surface p-6 shadow-md">
            <h2 className="text-lg font-semibold">
              {ownRec ? "Update your pick" : "Recommend to friends"}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              One pick per person per cafe — duplicate votes are blocked automatically.
            </p>

            <form onSubmit={submitRec} className="mt-5 space-y-4">
              <div>
                <Label htmlFor="rec-note">Share a quick tip</Label>
                <Textarea
                  id="rec-note"
                  rows={3}
                  required
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Best window seat for quiet mornings; solid Wi-Fi."
                />
              </div>

              <div>
                <Label>Good for</Label>
                <div className="flex flex-wrap gap-2">
                  {["studying", "working", "dates"].map((tag) => {
                    const active = selectedFor.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setSelectedFor((prev) =>
                            active ? prev.filter((x) => x !== tag) : [...prev, tag]
                          )
                        }
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? "border-accent bg-accent-soft text-accent"
                            : "border-border bg-surface text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <Label htmlFor="rec-vis">Who can see this</Label>
                <select
                  id="rec-vis"
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as "FRIENDS" | "PRIVATE")}
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="FRIENDS">Friends only (accepted friends)</option>
                  <option value="PRIVATE">Private (only me)</option>
                </select>
              </div>

              <Button type="submit" className="h-11 w-full rounded-xl text-sm" disabled={saving}>
                {saving ? "Saving..." : ownRec ? "Update recommendation" : "Save recommendation"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
