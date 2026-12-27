"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import {
  Bookmark,
  Coffee,
  Compass,
  LogOut,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/validator", label: "Filter lab", icon: ShieldCheck },
  { href: "/friends", label: "Friends", icon: Users },
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();

  const currentLabel =
    NAV_ITEMS.find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))?.label ??
    (pathname.startsWith("/cafes/") ? "Cafe details" : "Roastline");

  const initials = (session?.user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-surface md:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-border px-5">
          <Link href="/discover" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Coffee className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">Roastline</span>
          </Link>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 p-3">
          <p className="px-2.5 pb-2 text-xs font-medium text-muted-foreground">Mumbai · Demo</p>
          <ul className="space-y-0.5">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "border-border bg-surface-muted text-foreground"
                        : "border-transparent text-muted-foreground hover:bg-surface-muted/70 hover:text-foreground"
                    )}
                  >
                    <Icon
                      className={cn("h-4 w-4", active ? "text-accent" : "text-muted-foreground")}
                      strokeWidth={1.7}
                    />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-border p-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Every filter passes deterministic validation before querying. Friend picks stay private.
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border bg-surface px-4 md:px-6">
          <div className="flex items-center gap-3">
            <Link href="/discover" className="flex items-center gap-2 md:hidden">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Coffee className="h-4 w-4" strokeWidth={1.8} />
              </span>
            </Link>
            <p className="text-sm font-medium text-foreground">{currentLabel}</p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" strokeWidth={1.7} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.7} />
              )}
            </Button>

            <div className="hidden items-center gap-2 rounded-lg border border-border bg-surface-muted/60 px-2.5 py-1 text-xs sm:flex">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-accent-soft font-mono text-[10px] font-semibold text-accent">
                {initials}
              </span>
              <span className="font-medium text-foreground">
                {session?.user?.name || "Account"}
              </span>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void signOut({ callbackUrl: "/login" })}
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1380px] flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
