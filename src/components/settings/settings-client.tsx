"use client";

import { signOut } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge, Card, Input, Label } from "@/components/ui/primitives";

interface PrivacyPayload {
  user: {
    id: string;
    name: string;
    email: string;
    handle: string;
    city: string;
    aiDataConsent: boolean;
  };
  counts: {
    friends: number;
    recommendations: number;
    savedCafes: number;
    searches: number;
  };
  integrations: {
    openaiConfigured: boolean;
    googleMapsConfigured: boolean;
    mapProvider: string;
    rateLimit: string;
  };
  quota: {
    dailyLiveUsed: number;
    dailyLimit: number;
    dailyRemaining: number;
    todayCostUsd: number;
    monthCostUsd: number;
  };
}

export function SettingsClient() {
  const [data, setData] = useState<PrivacyPayload | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/settings/privacy", { cache: "no-store" });
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleConsent() {
    if (!data) return;
    setSaving(true);
    const next = !data.user.aiDataConsent;
    const res = await fetch("/api/settings/privacy", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aiDataConsent: next }),
    });
    setSaving(false);
    if (res.ok) {
      setData({ ...data, user: { ...data.user, aiDataConsent: next } });
      toast.success(next ? "AI consent enabled (store: false)" : "AI consent disabled (local parser)");
    }
  }

  async function deleteAccount() {
    if (confirmText !== "DELETE") {
      toast.error('Type "DELETE" to confirm.');
      return;
    }
    setDeleting(true);
    const res = await fetch("/api/settings/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: "DELETE" }),
    });
    setDeleting(false);
    if (res.ok) {
      toast.success("Account deleted");
      await signOut({ callbackUrl: "/" });
    } else {
      toast.error("Could not delete account.");
    }
  }

  if (!data) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">Loading settings...</Card>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-normal tracking-[-0.02em]">Settings and privacy</h1>
        <p className="mt-1 text-sm text-secondary-foreground">
          Control opt-in AI extraction, daily quota, and platform limits
        </p>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">{data.user.name}</h2>
            <p className="font-mono text-xs text-muted-foreground">
              @{data.user.handle} · {data.user.email} · {data.user.city}
            </p>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline">rateLimit: {data.integrations.rateLimit}</Badge>
            <Badge variant="outline">maps: Leaflet</Badge>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Friends", data.counts.friends],
            ["My picks", data.counts.recommendations],
            ["Saved cafes", data.counts.savedCafes],
            ["Searches", data.counts.searches],
          ].map(([label, val]) => (
            <div key={String(label)} className="rounded-lg border border-border bg-surface-muted/50 p-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-0.5 font-mono text-xl font-semibold">{val}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-sm font-semibold">AI extraction &amp; consent</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Live OpenAI calls always pass <code className="font-mono">store: false</code> and only send your search sentence.
          </p>

          <div className="mt-4 flex items-center justify-between rounded-lg border border-border p-3.5">
            <div>
              <p className="text-sm font-medium">AI data consent</p>
              <p className="text-xs text-muted-foreground">
                Off by default — runs deterministic local parser
              </p>
            </div>
            <Button
              size="sm"
              variant={data.user.aiDataConsent ? "primary" : "outline"}
              disabled={saving}
              onClick={() => void toggleConsent()}
            >
              {data.user.aiDataConsent ? "Enabled" : "Disabled"}
            </Button>
          </div>

          <div className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between rounded-lg border border-border px-3 py-2">
              <span className="text-muted-foreground">OpenAI API key configured</span>
              <Badge variant={data.integrations.openaiConfigured ? "accent" : "outline"}>
                {String(data.integrations.openaiConfigured)}
              </Badge>
            </div>
            <div className="flex justify-between rounded-lg border border-border px-3 py-2">
              <span className="text-muted-foreground">Google Maps key configured</span>
              <Badge variant="outline">{String(data.integrations.googleMapsConfigured)}</Badge>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold">Daily AI quota &amp; spend</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Cached queries and local rule-fallback runs do not consume quota.
          </p>

          <div className="mt-4 space-y-3 text-xs">
            <div className="flex justify-between font-mono">
              <span>Live requests today</span>
              <span>
                {data.quota.dailyLiveUsed} / {data.quota.dailyLimit} ({data.quota.dailyRemaining} left)
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full bg-accent"
                style={{
                  width: `${Math.min(
                    100,
                    (data.quota.dailyLiveUsed / Math.max(1, data.quota.dailyLimit)) * 100
                  )}%`,
                }}
              />
            </div>
            <div className="flex justify-between rounded-lg border border-border px-3 py-2 font-mono">
              <span className="font-sans text-muted-foreground">Today estimated spend</span>
              <span>${data.quota.todayCostUsd.toFixed(6)}</span>
            </div>
            <div className="flex justify-between rounded-lg border border-border px-3 py-2 font-mono">
              <span className="font-sans text-muted-foreground">Month estimated spend</span>
              <span>${data.quota.monthCostUsd.toFixed(6)}</span>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="inline-flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} /> Privacy, Maps, and Supabase notes
        </h2>
        <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
          <li>
            • <strong>Never sent to OpenAI:</strong> passwords, emails, friend graphs, private notes, or saved cafe lists.
          </li>
          <li>
            • <strong>Google Maps quota &amp; terms:</strong> default map runs on Leaflet + OpenStreetMap with zero API key needed. If you switch to Google Maps/Places (10k Essentials / 5k Pro / 1k Enterprise free monthly caps), review Google’s Places terms before sending Places content to a model.
          </li>
          <li>
            • <strong>Supabase pausing:</strong> free Supabase projects pause after ~7 days idle; schedule a lightweight keep-alive ping to <code className="font-mono">/api/health</code> or upgrade before sharing a permanent public demo.
          </li>
        </ul>
      </Card>

      <Card className="border-danger/30 p-5">
        <h2 className="text-sm font-semibold text-danger">Danger zone</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Permanently delete your account, friendships, recommendations, saved cafes, and search history.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <div className="w-56">
            <Label htmlFor="delete-confirm">Type DELETE to confirm</Label>
            <Input
              id="delete-confirm"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
            />
          </div>
          <Button
            variant="danger"
            disabled={confirmText !== "DELETE" || deleting}
            onClick={() => void deleteAccount()}
          >
            <Trash2 className="h-3.5 w-3.5" />
            {deleting ? "Deleting..." : "Delete account"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
