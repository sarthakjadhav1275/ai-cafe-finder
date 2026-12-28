"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  Coffee,
  Compass,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const PRIMARY_NAV = [
  { href: "/discover", label: "Explore", icon: Compass },
  { href: "/friends", label: "Friends", icon: Users },
  { href: "/saved", label: "Saved", icon: Bookmark },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const isWide = pathname === "/discover";
  const initials = (session?.user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Airbnb-style clean top navigation bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link href="/discover" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Coffee className="h-4 w-4" strokeWidth={1.9} />
            </span>
            <span className="text-[17px] font-bold tracking-tight text-accent">
              roastline
            </span>
          </Link>

          {/* Primary center nav (Airbnb clean destinations) */}
          <nav aria-label="Workspace navigation" className="hidden items-center gap-1 md:flex">
            {PRIMARY_NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-surface-muted text-foreground font-semibold"
                      : "text-muted-foreground hover:bg-surface-muted/60 hover:text-foreground"
                  )}
                >
                  <Icon className={cn("h-4 w-4", active ? "text-accent" : "")} strokeWidth={1.8} />
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Right actions: Filter lab link, theme toggle, Airbnb profile menu pill */}
          <div className="flex items-center gap-2">
            <Link
              href="/validator"
              className={cn(
                "hidden items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition-colors sm:inline-flex",
                pathname.startsWith("/validator")
                  ? "bg-accent-soft text-accent"
                  : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
              Filter lab
            </Link>

            <button
              type="button"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" strokeWidth={1.8} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.8} />
              )}
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-label="Account menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-10 items-center gap-2.5 rounded-full border border-border bg-surface pl-3 pr-1.5 text-sm shadow-xs transition-shadow hover:shadow-md cursor-pointer"
              >
                <Menu className="h-4 w-4 text-foreground" strokeWidth={1.8} />
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent font-mono text-[11px] font-semibold text-accent-foreground">
                  {initials}
                </span>
              </button>

              {menuOpen ? (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-border bg-surface py-1.5 shadow-xl">
                  <div className="border-b border-border px-4 py-2.5">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {session?.user?.name || "Account"}
                    </p>
                    <p className="truncate font-mono text-[11px] text-muted-foreground">
                      {session?.user?.email || ""}
                    </p>
                  </div>

                  <div className="py-1 md:hidden">
                    {PRIMARY_NAV.map(({ href, label, icon: Icon }) => (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-foreground hover:bg-surface-muted"
                      >
                        <Icon className="h-4 w-4 text-muted-foreground" strokeWidth={1.7} />
                        {label}
                      </Link>
                    ))}
                  </div>

                  <Link
                    href="/validator"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-foreground hover:bg-surface-muted"
                  >
                    <ShieldCheck className="h-4 w-4 text-muted-foreground" strokeWidth={1.7} />
                    Filter validator lab
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-foreground hover:bg-surface-muted"
                  >
                    <Settings className="h-4 w-4 text-muted-foreground" strokeWidth={1.7} />
                    Settings &amp; privacy
                  </Link>
                  <div className="my-1 border-t border-border" />
                  <button
                    type="button"
                    onClick={() => void signOut({ callbackUrl: "/login" })}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-foreground hover:bg-surface-muted cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 text-muted-foreground" strokeWidth={1.7} />
                    Sign out
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <main
        className={cn(
          "mx-auto w-full px-4 sm:px-6 lg:px-8",
          isWide ? "max-w-[1600px] py-4" : "max-w-6xl py-7"
        )}
      >
        {children}
      </main>
    </div>
  );
}
