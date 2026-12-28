import Link from "next/link";
import { ArrowRight, Coffee, Lock, ShieldCheck, Users } from "lucide-react";

const FEATURED_CARDS = [
  {
    name: "Quiet Leaf Roasters",
    meta: "Bandra West · Fiber Wi-Fi · Quiet",
    friends: 2,
    photo: "/cafes/cozy-study.jpg",
  },
  {
    name: "Kora Study House",
    meta: "Fort · Library quiet · Outlets",
    label: "Studying",
    photo: "/cafes/minimal-desk.jpg",
  },
  {
    name: "Hearth & Crumb",
    meta: "Colaba · Warm light · Cozy",
    label: "Dates",
    photo: "/cafes/bakery-date.jpg",
  },
  {
    name: "Verandah Brew Club",
    meta: "Juhu · Garden seating · Calm",
    label: "Outdoor",
    photo: "/cafes/outdoor-garden.jpg",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Coffee className="h-4 w-4" strokeWidth={1.5} />
            </span>
            <span className="text-base font-medium tracking-tight">Roastline</span>
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-sm text-secondary-foreground transition-colors duration-150 hover:text-foreground"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground transition-colors duration-150 hover:bg-accent-hover"
            >
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h1 className="font-display text-4xl font-normal tracking-[-0.02em] text-foreground md:text-5xl md:leading-[1.06]">
              Mumbai cafes matched to how you actually work
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-secondary-foreground">
              Search by noise level, Wi-Fi speed, power outlets, and friends’ picks. Every filter is checked in code before a query runs.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/login"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-medium text-accent-foreground transition-colors duration-150 hover:bg-accent-hover active:scale-[0.98]"
              >
                Explore Mumbai cafes
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
              <Link
                href="/register"
                className="inline-flex h-11 items-center rounded-lg border border-border bg-surface px-5 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-surface-muted active:scale-[0.98]"
              >
                Create account
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {FEATURED_CARDS.map((card) => (
              <Link key={card.name} href="/login" className="group block">
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-surface-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.photo}
                    alt={card.name}
                    className="h-full w-full object-cover transition-opacity duration-150 group-hover:opacity-95"
                  />
                  <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-md bg-surface/95 px-2 py-1 text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(38,29,22,0.08)]">
                    {card.friends ? (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                        {card.friends} friend picks
                      </>
                    ) : (
                      card.label
                    )}
                  </span>
                </div>
                <p className="mt-2 text-sm font-medium text-foreground">{card.name}</p>
                <p className="text-xs text-muted-foreground">{card.meta}</p>
              </Link>
            ))}
          </div>
        </div>

        <section className="mt-20 grid gap-6 border-t border-border pt-12 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface p-6">
            <ShieldCheck className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
            <h2 className="mt-4 text-base font-medium">Validated search filters</h2>
            <p className="mt-2 text-sm leading-relaxed text-secondary-foreground">
              Every query passes <code className="font-mono text-xs">cleanFilters()</code> before running. Out-of-range ratings, bad types, and unknown keys are dropped transparently.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-6">
            <Users className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
            <h2 className="mt-4 text-base font-medium">Each friend counts once</h2>
            <p className="mt-2 text-sm leading-relaxed text-secondary-foreground">
              Accepted friends boost matched cafes by +0.10 each, capped at +0.30. Duplicate picks per cafe are blocked in PostgreSQL.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-6">
            <Lock className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
            <h2 className="mt-4 text-base font-medium">Private by default</h2>
            <p className="mt-2 text-sm leading-relaxed text-secondary-foreground">
              Row-level security (<code className="font-mono text-xs">prisma/rls.sql</code>) hides private drafts and non-friend picks. Live OpenAI calls require opt-in consent with <code className="font-mono text-xs">store: false</code>.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 text-xs text-muted-foreground">
          <span>Roastline — Grounded cafe search with friend-scoped picks</span>
          <span className="font-mono">Leaflet + OpenStreetMap · Synthetic Mumbai demo data</span>
        </div>
      </footer>
    </div>
  );
}
