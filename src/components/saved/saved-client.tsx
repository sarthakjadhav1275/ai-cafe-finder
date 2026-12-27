"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Bookmark, MapPin, Plug, Volume2, Wifi } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/primitives";

interface SavedMatch {
  cafe: {
    id: string;
    slug: string;
    name: string;
    neighborhood: string;
    wifiRating: number;
    noiseLevel: number;
    hasOutlets: boolean;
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
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Saved cafes</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your bookmarked spots across Mumbai. Saved lists are private to your account.
        </p>
      </div>

      {loading ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">Loading saved cafes...</Card>
      ) : saved.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-semibold">No saved cafes yet</p>
          <Link href="/discover" className="mt-2 inline-block text-xs text-accent hover:underline">
            Explore cafes
          </Link>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {saved.map(({ cafe, labels, uniqueFriends }) => (
            <Card key={cafe.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    href={`/cafes/${cafe.slug}`}
                    className="text-base font-semibold text-foreground hover:text-accent hover:underline"
                  >
                    {cafe.name}
                  </Link>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" /> {cafe.neighborhood}
                  </p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => void remove(cafe.id)}>
                  <Bookmark className="h-4 w-4 fill-accent text-accent" />
                </Button>
              </div>
              <div className="mt-3 flex flex-wrap gap-3 font-mono text-xs text-foreground">
                <span className="inline-flex items-center gap-1">
                  <Wifi className="h-3.5 w-3.5 text-muted-foreground" /> {cafe.wifiRating}/5
                </span>
                <span className="inline-flex items-center gap-1">
                  <Volume2 className="h-3.5 w-3.5 text-muted-foreground" /> {cafe.noiseLevel}/5
                </span>
                <span className="inline-flex items-center gap-1">
                  <Plug className="h-3.5 w-3.5 text-muted-foreground" />
                  {cafe.hasOutlets ? "Outlets" : "No outlets"}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {labels.map((l) => (
                  <Badge key={l} variant="accent">
                    Best for {l}
                  </Badge>
                ))}
                {uniqueFriends.length > 0 ? (
                  <Badge variant="outline">
                    {uniqueFriends.length} friend {uniqueFriends.length === 1 ? "pick" : "picks"}
                  </Badge>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
