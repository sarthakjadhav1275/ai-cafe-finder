"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Input, Label } from "@/components/ui/primitives";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    setLoading(false);

    if (res?.error) {
      if (res.error === "DATABASE_UNAVAILABLE") {
        setError("Database is unreachable. Start PostgreSQL (or Docker Desktop) and check DATABASE_URL.");
      } else {
        setError("Invalid email or password.");
      }
      return;
    }

    router.push("/discover");
    router.refresh();
  }

  return (
    <Card className="w-full max-w-sm p-6 shadow-sm">
      <h1 className="text-lg font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Open your cafe map, filter lab, and friends’ picks
      </p>

      {error ? (
        <div className="mt-4 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="maya@roastline.local"
          />
        </div>
        <div>
          <Label htmlFor="login-password">Password</Label>
          <Input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {loading ? "Signing in..." : "Sign in"}
        </Button>
      </form>

      <div className="mt-5 rounded-lg border border-border bg-surface-muted/60 p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-semibold text-foreground">Seeded demo account</p>
            <p className="mt-0.5 font-mono text-muted-foreground">
              maya@roastline.local / CafePass123!
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setEmail("maya@roastline.local");
              setPassword("CafePass123!");
            }}
          >
            Fill
          </Button>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Privacy test user (not a friend): <span className="font-mono">stranger@roastline.local</span>
        </p>
      </div>

      <p className="mt-5 text-center text-xs text-muted-foreground">
        No account yet?{" "}
        <Link href="/register" className="font-medium text-accent hover:underline">
          Create account
        </Link>
      </p>
    </Card>
  );
}
