"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Heart, MapPin } from "lucide-react";
import { toast } from "sonner";
import { getCafePhoto } from "@/lib/cafe-photos";
import { getNoiseLabel, getPriceLabel, getWifiLabel } from "@/lib/cafe-rules";

interface SavedMatch {
  cafe: {
    id: string;
    slug: string;
    name: string;
    neighborhood: string;
    wifiRating: number;
    noiseLevel: number;
    hasOutlets: boolean;
    vibes?: string[];
    seating?: string[];
    priceTier?: number;
    specialty: string;
  };
  labels: string[];
  uniqueFriends: string[];
}

export function SavedClient() {
  const [saved, setSaved] = useState<SavedMatch[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/saved", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setSaved(data.saved ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove(cafeId: string) {
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cafeId }),
    });
    if (res.ok) {
      setSaved((prev) => prev.filter((s) => s.cafe.id !== cafeId));
      toast.success("Removed from saved");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-normal tracking-[-0.02em]">Saved cafes</h1>
        <p className="mt-1 text-sm text-secondary-foreground">
          Private wishlist across Mumbai
        </p>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="space-y-2">
              <div className="aspect-[4/3] rounded-2xl bg-surface-muted" />
              <div className="h-4 w-2/3 rounded bg-surface-muted" />
            </div>
          ))}
        </div>
      ) : saved.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface-muted/40 p-16 text-center">
          <p className="text-base font-medium">No saved cafes yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tap the heart on any cafe card to save it here
          </p>
          <Link
            href="/discover"
            className="mt-5 inline-flex h-10 items-center rounded-lg bg-accent px-5 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
          >
            Explore cafes
          </Link>
        </div>
      ) : (
        <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map(({ cafe, labels, uniqueFriends }) => {
            const photo = getCafePhoto(cafe.slug, cafe.vibes, cafe.seating);
            return (
              <article key={cafe.id} className="group">
                <div className="relative overflow-hidden rounded-2xl border border-border bg-surface-muted">
                  <Link href={`/cafes/${cafe.slug}`} className="block aspect-[4/3] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo}
                      alt={cafe.name}
                      className="h-full w-full object-cover transition-opacity duration-150 group-hover:opacity-95"
                    />
                  </Link>
                  {uniqueFriends.length > 0 ? (
                    <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-md bg-surface/95 px-2 py-1 text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(38,29,22,0.08)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                      {uniqueFriends.length} friend {uniqueFriends.length === 1 ? "pick" : "picks"}
                    </span>
                  ) : labels[0] ? (
                    <span className="pointer-events-none absolute left-2 top-2 rounded-md bg-surface/95 px-2 py-1 text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(38,29,22,0.08)]">
                      {labels[0].charAt(0).toUpperCase() + labels[0].slice(1)}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    aria-label={`Remove ${cafe.name} from saved`}
                    onClick={() => void remove(cafe.id)}
                    className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-md bg-black/30 text-white transition-colors duration-150 hover:bg-black/45 active:scale-[0.96] cursor-pointer"
                  >
                    <Heart className="h-4 w-4 fill-[#e11d48] text-[#e11d48]" strokeWidth={1.5} />
                  </button>
                </div>

                <Link
                  href={`/cafes/${cafe.slug}`}
                  className="mt-3 block truncate text-sm font-medium text-foreground hover:underline"
                >
                  {cafe.name}
                </Link>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} /> {cafe.neighborhood}
                  {cafe.priceTier ? ` · ${getPriceLabel(cafe.priceTier)}` : ""}
                </p>
                <p className="mt-1 text-xs text-secondary-foreground">
                  {getWifiLabel(cafe.wifiRating)} Wi-Fi · {getNoiseLabel(cafe.noiseLevel)}
                  {cafe.hasOutlets ? " · Outlets" : ""}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
