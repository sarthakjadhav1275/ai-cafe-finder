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
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/discover" className="flex shrink-0 items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Coffee className="h-4 w-4" strokeWidth={1.5} />
            </span>
            <span className="text-base font-medium tracking-tight text-foreground">
              Roastline
            </span>
          </Link>

          <nav aria-label="Workspace navigation" className="hidden items-center gap-1 md:flex">
            {PRIMARY_NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors duration-150",
                    active
                      ? "bg-surface-muted text-foreground"
                      : "text-muted-foreground hover:bg-surface-muted/60 hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn("h-4 w-4", active ? "text-foreground" : "text-muted-foreground")}
                    strokeWidth={1.5}
                  />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/validator"
              className={cn(
                "hidden h-9 items-center gap-2 rounded-lg px-3 text-sm transition-colors duration-150 sm:inline-flex",
                pathname.startsWith("/validator")
                  ? "bg-surface-muted font-medium text-foreground"
                  : "text-muted-foreground hover:bg-surface-muted/60 hover:text-foreground"
              )}
            >
              <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />
              Filter lab
            </Link>

            <button
              type="button"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-surface-muted hover:text-foreground cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-label="Account menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-9 items-center gap-2 rounded-lg border border-border bg-surface pl-2 pr-1 text-sm transition-colors duration-150 hover:bg-surface-muted/50 cursor-pointer"
              >
                <Menu className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent font-mono text-xs font-medium text-accent-foreground">
                  {initials}
                </span>
              </button>

              {menuOpen ? (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-[0_8px_24px_rgba(38,29,22,0.1)]">
                  <div className="border-b border-border px-4 py-3">
                    <p className="truncate text-sm font-medium text-foreground">
                      {session?.user?.name || "Account"}
                    </p>
                    <p className="truncate font-mono text-xs text-muted-foreground">
                      {session?.user?.email || ""}
                    </p>
                  </div>

                  <div className="py-1 md:hidden">
                    {PRIMARY_NAV.map(({ href, label, icon: Icon }) => (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setMenuOpen(false)}
                        className="flex h-9 items-center gap-2.5 px-4 text-sm text-foreground hover:bg-surface-muted"
                      >
                        <Icon className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                        {label}
                      </Link>
                    ))}
                  </div>

                  <Link
                    href="/validator"
                    onClick={() => setMenuOpen(false)}
                    className="flex h-9 items-center gap-2.5 px-4 text-sm text-foreground hover:bg-surface-muted"
                  >
                    <ShieldCheck className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                    Filter validator lab
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex h-9 items-center gap-2.5 px-4 text-sm text-foreground hover:bg-surface-muted"
                  >
                    <Settings className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                    Settings and privacy
                  </Link>
                  <div className="my-1 border-t border-border" />
                  <button
                    type="button"
                    onClick={() => void signOut({ callbackUrl: "/login" })}
                    className="flex h-9 w-full items-center gap-2.5 px-4 text-left text-sm text-foreground hover:bg-surface-muted cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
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
          isWide ? "max-w-[1600px] py-6" : "max-w-6xl py-8"
        )}
      >
        {children}
      </main>
    </div>
  );
}
