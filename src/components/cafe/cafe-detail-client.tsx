"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Clock,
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
    toast.success(saved ? "Saved" : "Removed from saved");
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
    return <Card className="p-8 text-center text-sm text-muted-foreground">Loading cafe...</Card>;
  }
  if (!match) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm font-semibold">Cafe not found</p>
        <Link href="/discover" className="mt-2 inline-block text-xs text-accent hover:underline">
          Back to discover
        </Link>
      </Card>
    );
  }

  const c = match.cafe;
  const ownRec = c.friendRecommendations.find((r) => r.isOwn);

  return (
    <div className="space-y-5">
      <Link
        href="/discover"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to discover
      </Link>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-semibold tracking-tight">{c.name}</h1>
                  <Badge variant="outline">{getPriceLabel(c.priceTier)}</Badge>
                </div>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" /> {c.address}
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" /> {c.hours} · Signature: {c.specialty}
                </p>
              </div>
              <Button variant={c.saved ? "primary" : "outline"} size="sm" onClick={toggleSave}>
                <Bookmark className={`h-3.5 w-3.5 ${c.saved ? "fill-current" : ""}`} />
                {c.saved ? "Saved" : "Save cafe"}
              </Button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-foreground">{c.summary}</p>

            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-border bg-surface-muted/60 p-3">
                <Wifi className="h-4 w-4 text-accent" />
                <p className="mt-1.5 font-mono text-lg font-semibold">{c.wifiRating}/5</p>
                <p className="text-xs text-muted-foreground">{getWifiLabel(c.wifiRating)} Wi-Fi</p>
              </div>
              <div className="rounded-lg border border-border bg-surface-muted/60 p-3">
                <Volume2 className="h-4 w-4 text-accent" />
                <p className="mt-1.5 font-mono text-lg font-semibold">{c.noiseLevel}/5</p>
                <p className="text-xs text-muted-foreground">{getNoiseLabel(c.noiseLevel)}</p>
              </div>
              <div className="rounded-lg border border-border bg-surface-muted/60 p-3">
                <Plug className="h-4 w-4 text-accent" />
                <p className="mt-1.5 font-mono text-lg font-semibold">
                  {c.hasOutlets ? "Yes" : "No"}
                </p>
                <p className="text-xs text-muted-foreground">Power outlets</p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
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
                  {s}
                </Badge>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-accent" />
                <h2 className="text-base font-semibold">Friends’ recommendations</h2>
              </div>
              <Badge variant="outline">
                +{match.friendBoost.toFixed(1)} boost ({match.uniqueFriends.length} unique)
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Only accepted friends can view FRIENDS-scoped notes. Private notes stay visible only to their author.
            </p>

            <div className="mt-4 space-y-2.5">
              {c.friendRecommendations.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
                  No recommendations visible to you for this cafe yet.
                </p>
              ) : (
                c.friendRecommendations.map((rec) => (
                  <div key={rec.id} className="rounded-lg border border-border bg-surface-muted/40 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-foreground">{rec.authorName}</span>
                        <span className="font-mono text-muted-foreground">@{rec.authorHandle}</span>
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
                    <p className="mt-1.5 text-sm text-foreground">{rec.note}</p>
                    {rec.recommendedFor.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1">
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
          </Card>
        </div>

        <div className="space-y-5 lg:col-span-5">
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
                score: match.score,
                uniqueFriendsCount: match.uniqueFriends.length,
                labels: match.labels,
              },
            ]}
            selectedId={c.id}
            heightClass="h-[260px]"
          />

          <Card className="p-5">
            <h2 className="text-base font-semibold">
              {ownRec ? "Update your recommendation" : "Recommend this cafe"}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              One pick per person per cafe (enforced by unique database constraint).
            </p>

            <form onSubmit={submitRec} className="mt-4 space-y-3.5">
              <div>
                <Label htmlFor="rec-note">Why do you recommend it?</Label>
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
                <div className="flex flex-wrap gap-1.5">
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
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          active
                            ? "border-accent bg-accent-soft text-accent"
                            : "border-border bg-surface text-muted-foreground"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <Label htmlFor="rec-vis">Visibility</Label>
                <select
                  id="rec-vis"
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as "FRIENDS" | "PRIVATE")}
                  className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="FRIENDS">Friends only (accepted friends)</option>
                  <option value="PRIVATE">Private (only me)</option>
                </select>
              </div>

              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Saving..." : ownRec ? "Update recommendation" : "Save recommendation"}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
