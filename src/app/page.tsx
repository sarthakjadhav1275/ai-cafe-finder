import Link from "next/link";
import { ArrowRight, Check, Coffee, Lock, ShieldCheck, Users } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-surface/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Coffee className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <span className="text-base font-semibold tracking-tight">Roastline</span>
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
            >
              Create account
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h1 className="text-4xl font-semibold tracking-tight text-foreground md:text-[46px] md:leading-[1.08]">
              Cafes matched to your vibe, verified before they run
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
              Describe the noise, Wi-Fi, outlets, and seating you need. Roastline turns plain English
              into strict, validated filters, explains why every cafe matched, and boosts friends’
              picks once—without leaking private notes.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
              >
                Explore Mumbai demo <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-lg border border-border bg-surface px-5 text-sm font-medium text-foreground hover:bg-surface-muted"
              >
                Sign in
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-accent" strokeWidth={2} />
                Opt-in OpenAI with store disabled
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-accent" strokeWidth={2} />
                Local parser fallback + RLS policies
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-border pb-3.5">
                <div>
                  <p className="text-xs text-muted-foreground">Filter validation preview</p>
                  <p className="mt-0.5 text-sm font-semibold">
                    “Quiet cozy cafe with sofa, fast wifi &amp; outlets”
                  </p>
                </div>
                <span className="rounded-md bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-medium text-accent">
                  cleanFilters()
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-amber-border bg-amber-soft/70 p-3">
                  <p className="text-[11px] font-semibold text-amber">Dropped bad model output</p>
                  <ul className="mt-1.5 space-y-1 font-mono text-[11px] text-foreground">
                    <li>noise_max: 9 → clipped to 5</li>
                    <li>wifi_min: &quot;fast&quot; → bad type</li>
                    <li>vibe: &quot;vibes&quot; → unknown</li>
                    <li>budget: 5 → unknown key</li>
                  </ul>
                </div>

                <div className="rounded-lg border border-border bg-surface-muted/70 p-3">
                  <p className="text-[11px] font-semibold text-foreground">Validated query</p>
                  <pre className="mt-1.5 font-mono text-[11px] leading-relaxed text-muted-foreground">
{`{
  "noise_max": 5,
  "outlets": true,
  "vibe": ["cozy", "quiet"],
  "seating": ["sofa"]
}`}
                  </pre>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="text-sm font-semibold">Quiet Leaf Roasters</p>
                    <p className="text-xs text-muted-foreground">
                      Bandra West · Wi-Fi 5/5 · Noise 2/5 · Outlets
                    </p>
                    <p className="mt-1 text-[11px] text-accent">
                      Studying · Working · Dates · +0.2 friend boost (ann, bo)
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-foreground">1.20</span>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border/70 bg-surface-muted/40 p-3">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Verandah Brew Club</p>
                    <p className="text-xs text-muted-foreground">Juhu · Dropped from results</p>
                  </div>
                  <span className="rounded-md border border-amber-border bg-amber-soft px-2 py-0.5 text-[11px] font-medium text-amber">
                    no outlets
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <section className="mt-20 grid gap-6 border-t border-border pt-12 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface p-5">
            <ShieldCheck className="h-5 w-5 text-accent" strokeWidth={1.7} />
            <h2 className="mt-3 text-sm font-semibold">Never trusts raw model JSON</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Every extracted filter passes strict type checks, 1–5 integer clipping, and vibe/seating
              allowlists. Dropped keys and warnings appear right beside your results.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5">
            <Users className="h-5 w-5 text-accent" strokeWidth={1.7} />
            <h2 className="mt-3 text-sm font-semibold">Friends counted once</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Each accepted friend adds +0.10 to a cafe’s score (capped at +0.30). Duplicate picks are
              blocked both in PostgreSQL and in the ranking engine.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5">
            <Lock className="h-5 w-5 text-accent" strokeWidth={1.7} />
            <h2 className="mt-3 text-sm font-semibold">Row-level friend privacy</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Ships with PostgreSQL/Supabase RLS policies (<code className="font-mono text-xs">prisma/rls.sql</code>) and matching API guards
              so strangers and private drafts never leak across accounts.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 text-xs text-muted-foreground">
          <span>Roastline — Validated cafe matching with friend-scoped recommendations</span>
          <span className="font-mono">Leaflet + OpenStreetMap · Synthetic Mumbai demo data</span>
        </div>
      </footer>
    </div>
  );
}
