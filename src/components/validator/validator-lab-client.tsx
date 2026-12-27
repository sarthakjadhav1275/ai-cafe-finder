"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Play, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge, Card, Textarea } from "@/components/ui/primitives";

const PRESETS: Array<{ label: string; json: string }> = [
  {
    label: "Lab 4 adversarial payload",
    json: JSON.stringify(
      {
        noise_max: 9,
        wifi_min: "fast",
        outlets: true,
        vibe: ["cozy", "vibes", "quiet"],
        seating: ["sofa"],
        budget: 5,
      },
      null,
      2
    ),
  },
  {
    label: "Boolean-as-rating trap",
    json: JSON.stringify({ noise_max: true, wifi_min: false, outlets: "yes" }, null, 2),
  },
  {
    label: "Unknown keys / injection attempt",
    json: JSON.stringify(
      {
        noise_max: 2,
        wifi_min: 4,
        outlets: true,
        where: "1=1; DROP TABLE Cafe;",
        vibe: ["minimal", "cyberpunk"],
      },
      null,
      2
    ),
  },
  {
    label: "Clean valid payload",
    json: JSON.stringify(
      { noise_max: 2, wifi_min: 4, outlets: true, vibe: ["cozy", "quiet"], seating: ["sofa"] },
      null,
      2
    ),
  },
];

interface ValidatorResponse {
  cleanFilters: Record<string, unknown>;
  warnings: string[];
  droppedKeys: string[];
  clippedKeys: string[];
  rankedCount: number;
  droppedCount: number;
  ranked: Array<{
    cafe: { id: string; slug: string; name: string; neighborhood: string; wifiRating: number; noiseLevel: number };
    score: number;
    labels: string[];
  }>;
  dropped: Array<{ cafeId: string; name: string; reason: string; detail: string }>;
}

export function ValidatorLabClient() {
  const [rawJson, setRawJson] = useState(PRESETS[0].json);
  const [result, setResult] = useState<ValidatorResponse | null>(null);
  const [loading, setLoading] = useState(false);

  async function runValidation(payloadOverride?: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/validator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawJson: payloadOverride ?? rawJson }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Validation failed");
      setResult(body);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Validation failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Filter validator lab</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Paste intentionally broken or adversarial model output to see <code className="font-mono">cleanFilters()</code> sanitize it before any query runs.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Button
            key={p.label}
            variant="outline"
            size="sm"
            onClick={() => {
              setRawJson(p.json);
              void runValidation(p.json);
            }}
          >
            {p.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Raw model JSON</h2>
            <Badge variant="outline">untrusted input</Badge>
          </div>
          <Textarea
            aria-label="Raw model filter JSON"
            rows={12}
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            className="mt-3 font-mono text-xs"
          />
          <Button className="mt-3 w-full" onClick={() => void runValidation()} disabled={loading}>
            <Play className="h-3.5 w-3.5" />
            {loading ? "Validating..." : "Run cleanFilters() & rank cafes"}
          </Button>

          <div className="mt-4 rounded-lg border border-border bg-surface-muted/60 p-3 text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">Enforced rules</p>
            <ul className="mt-1 space-y-1 font-mono text-[11px]">
              <li>• noise_max / wifi_min: strict int, clipped [1, 5]</li>
              <li>• booleans rejected for integer ratings</li>
              <li>• outlets: strict boolean only</li>
              <li>• vibe: cozy, quiet, lively, minimal</li>
              <li>• seating: bar, table, sofa, outdoor</li>
              <li>• unknown keys dropped cleanly</li>
            </ul>
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-7">
          {!result ? (
            <Card className="flex h-full min-h-[260px] flex-col items-center justify-center p-8 text-center">
              <ShieldCheck className="h-8 w-8 text-accent" strokeWidth={1.6} />
              <p className="mt-3 text-sm font-semibold">Ready to inspect raw output</p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Pick a preset above or click Run to verify which keys are kept, clipped, or rejected.
              </p>
            </Card>
          ) : (
            <>
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">Sanitized output</h2>
                  <div className="flex gap-2">
                    <Badge variant={result.warnings.length > 0 ? "amber" : "accent"}>
                      {result.warnings.length} warnings
                    </Badge>
                    <Badge variant="outline">
                      {result.rankedCount} matched · {result.droppedCount} dropped
                    </Badge>
                  </div>
                </div>

                <pre className="mt-3 overflow-x-auto rounded-lg border border-accent/25 bg-accent-soft/60 p-3 font-mono text-xs text-foreground">
                  {JSON.stringify(result.cleanFilters, null, 2)}
                </pre>

                {result.warnings.length > 0 ? (
                  <div className="mt-3 rounded-lg border border-amber-border bg-amber-soft p-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-amber">
                      <AlertTriangle className="h-3.5 w-3.5" /> Dropped or clipped by validator
                    </p>
                    <ul className="mt-1.5 space-y-1 font-mono text-[11px] text-foreground">
                      {result.warnings.map((w, i) => (
                        <li key={`${w}-${i}`}>• {w}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-accent">
                    <CheckCircle2 className="h-3.5 w-3.5" /> All fields passed validation cleanly.
                  </p>
                )}
              </Card>

              <Card className="p-5">
                <h2 className="text-sm font-semibold">Top matched cafes</h2>
                <div className="mt-3 divide-y divide-border">
                  {result.ranked.map((r) => (
                    <div key={r.cafe.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                      <div>
                        <Link
                          href={`/cafes/${r.cafe.slug}`}
                          className="font-semibold text-foreground hover:text-accent hover:underline"
                        >
                          {r.cafe.name}
                        </Link>
                        <p className="text-muted-foreground">
                          {r.cafe.neighborhood} · Wi-Fi {r.cafe.wifiRating}/5 · Noise {r.cafe.noiseLevel}/5
                        </p>
                      </div>
                      <span className="font-mono font-semibold">{r.score.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </Card>

              {result.dropped.length > 0 ? (
                <Card className="p-5">
                  <h2 className="text-sm font-semibold">Dropped by hard filters</h2>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {result.dropped.map((d) => (
                      <div
                        key={d.cafeId}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-muted/40 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-foreground">{d.name}</span>
                        <Badge variant="amber">{d.reason}</Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
