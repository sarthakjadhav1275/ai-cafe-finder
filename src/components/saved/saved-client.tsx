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
        <h1 className="text-2xl font-semibold tracking-tight">Saved cafes</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your private wishlist of favorite spots across Mumbai.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="space-y-2.5">
              <div className="aspect-[4/3] animate-pulse rounded-2xl bg-surface-muted" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-surface-muted" />
            </div>
          ))}
        </div>
      ) : saved.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface-muted/40 p-16 text-center">
          <p className="text-base font-semibold">No saved cafes yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tap the heart on any cafe card to save it here.
          </p>
          <Link
            href="/discover"
            className="mt-4 inline-flex h-10 items-center rounded-full bg-accent px-5 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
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
                <div className="relative overflow-hidden rounded-2xl bg-surface-muted">
                  <Link href={`/cafes/${cafe.slug}`} className="block aspect-[4/3] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo}
                      alt={cafe.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </Link>
                  {uniqueFriends.length > 0 ? (
                    <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-sm">
                      Friend pick · {uniqueFriends.length}
                    </span>
                  ) : labels[0] ? (
                    <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-sm">
                      Best for {labels[0]}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    aria-label={`Remove ${cafe.name} from saved`}
                    onClick={() => void remove(cafe.id)}
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-sm hover:scale-110 cursor-pointer"
                  >
                    <Heart className="h-4 w-4 fill-[#e11d48] text-[#e11d48]" strokeWidth={2} />
                  </button>
                </div>

                <Link
                  href={`/cafes/${cafe.slug}`}
                  className="mt-2.5 block truncate text-[15px] font-semibold text-foreground hover:underline"
                >
                  {cafe.name}
                </Link>
                <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted-foreground">
                  <MapPin className="h-3 w-3" /> {cafe.neighborhood}
                  {cafe.priceTier ? ` · ${getPriceLabel(cafe.priceTier)}` : ""}
                </p>
                <p className="mt-0.5 text-[13px] text-muted-foreground">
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
