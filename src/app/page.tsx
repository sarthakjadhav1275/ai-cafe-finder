import Link from "next/link";
import { ArrowRight, Coffee, Lock, ShieldCheck, Users } from "lucide-react";

const FEATURED_CARDS = [
  {
    name: "Quiet Leaf Roasters",
    meta: "Bandra West · Fiber Wi-Fi · Quiet",
    badge: "Friend pick · 2",
    photo: "/cafes/cozy-study.jpg",
  },
  {
    name: "Kora Study House",
    meta: "Fort · Library quiet · Outlets",
    badge: "Best for studying",
    photo: "/cafes/minimal-desk.jpg",
  },
  {
    name: "Hearth & Crumb",
    meta: "Colaba · Warm light · Cozy",
    badge: "Best for dates",
    photo: "/cafes/bakery-date.jpg",
  },
  {
    name: "Verandah Brew Club",
    meta: "Juhu · Garden seating · Calm",
    badge: "Outdoor spot",
    photo: "/cafes/outdoor-garden.jpg",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Coffee className="h-4 w-4" strokeWidth={1.9} />
            </span>
            <span className="text-[17px] font-bold tracking-tight text-accent">roastline</span>
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-full px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
            >
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-14 md:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-semibold tracking-tight text-foreground md:text-[48px] md:leading-[1.08]">
            Find your next favorite cafe in seconds
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Search by vibe, noise level, Wi-Fi speed, outlets, and friends’ picks across Mumbai —
            backed by strict filter validation and private friend-only sharing.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-6 text-sm font-medium text-accent-foreground shadow-sm hover:bg-accent-hover"
            >
              Explore Mumbai cafes <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
            </Link>
            <Link
              href="/register"
              className="inline-flex h-11 items-center rounded-full border border-border bg-surface px-6 text-sm font-medium text-foreground hover:bg-surface-muted"
            >
              Create account
            </Link>
          </div>
        </div>

        {/* Airbnb-style 4-card cafe showcase */}
        <section className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_CARDS.map((card) => (
            <Link key={card.name} href="/login" className="group block">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.photo}
                  alt={card.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
                <span className="absolute left-3 top-3 rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-sm">
                  {card.badge}
                </span>
              </div>
              <p className="mt-2.5 text-[15px] font-semibold text-foreground group-hover:underline">
                {card.name}
              </p>
              <p className="text-[13px] text-muted-foreground">{card.meta}</p>
            </Link>
          ))}
        </section>

        {/* Three plain-English trust pillars */}
        <section className="mt-16 grid gap-6 border-t border-border pt-12 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <ShieldCheck className="h-5 w-5 text-accent" strokeWidth={1.8} />
            <h2 className="mt-3 text-base font-semibold">Safe, validated AI search</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Every filter goes through <code className="font-mono text-xs">cleanFilters()</code>{" "}
              before running — bad types, wild ratings, and unknown keys are dropped transparently.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-6">
            <Users className="h-5 w-5 text-accent" strokeWidth={1.8} />
            <h2 className="mt-3 text-base font-semibold">Real friend picks, counted once</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Each accepted friend adds a fair boost to cafes they love (capped at +0.30). Duplicate
              recommendations are blocked in PostgreSQL.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-6">
            <Lock className="h-5 w-5 text-accent" strokeWidth={1.8} />
            <h2 className="mt-3 text-base font-semibold">Private by default</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Row-level security (<code className="font-mono text-xs">prisma/rls.sql</code>) ensures
              strangers and private drafts stay hidden, with opt-in OpenAI (<code className="font-mono text-xs">store: false</code>).
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 text-xs text-muted-foreground">
          <span>Roastline — Airbnb-style cafe discovery backed by validated filters &amp; RLS</span>
          <span className="font-mono">Leaflet + OpenStreetMap · Synthetic Mumbai demo data</span>
        </div>
      </footer>
    </div>
  );
}
