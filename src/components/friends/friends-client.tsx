"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Check, Lock, Trash2, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge, Card, Input, Label } from "@/components/ui/primitives";

interface FriendPerson {
  friendshipId: string;
  userId: string;
  name: string;
  handle: string;
}

interface RecItem {
  id: string;
  cafe: { id: string; slug: string; name: string; neighborhood: string };
  authorName: string;
  authorHandle: string;
  note: string;
  recommendedFor: string[];
  visibility: "FRIENDS" | "PRIVATE";
  isOwn: boolean;
}

export function FriendsClient() {
  const [accepted, setAccepted] = useState<FriendPerson[]>([]);
  const [incoming, setIncoming] = useState<FriendPerson[]>([]);
  const [outgoing, setOutgoing] = useState<FriendPerson[]>([]);
  const [recs, setRecs] = useState<RecItem[]>([]);
  const [handleInput, setHandleInput] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    const [fRes, rRes] = await Promise.all([
      fetch("/api/friends", { cache: "no-store" }),
      fetch("/api/recommendations", { cache: "no-store" }),
    ]);
    if (fRes.ok) {
      const f = await fRes.json();
      setAccepted(f.accepted ?? []);
      setIncoming(f.incoming ?? []);
      setOutgoing(f.outgoing ?? []);
    }
    if (rRes.ok) {
      const r = await rRes.json();
      setRecs(r.recommendations ?? []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function sendRequest(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handleOrEmail: handleInput }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Could not send request");
      setHandleInput("");
      toast.success("Friend request sent");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send request");
    } finally {
      setSending(false);
    }
  }

  async function respond(friendshipId: string, action: "accept" | "decline") {
    const res = await fetch(`/api/friends/${friendshipId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      toast.success(action === "accept" ? "Friend added" : "Request declined");
      await load();
    }
  }

  async function removeFriend(friendshipId: string) {
    const res = await fetch(`/api/friends/${friendshipId}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Removed");
      await load();
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-normal tracking-[-0.02em]">Friends and private picks</h1>
        <p className="mt-1 text-sm text-secondary-foreground">
          Each accepted friend adds +0.10 to matched cafes (capped at +0.30). Non-friends never see your recommendations.
        </p>
      </div>

      <Card className="border-accent/25 bg-accent-soft/50 p-4 text-xs text-foreground">
        <p className="inline-flex items-center gap-1.5 font-medium text-accent">
          <Lock className="h-4 w-4" strokeWidth={1.5} /> Row-level privacy enforced
        </p>
        <p className="mt-1 text-muted-foreground">
          PostgreSQL RLS policies in <code className="font-mono">prisma/rls.sql</code> and matching API guards hide private drafts and non-friend accounts. Try signing in as{" "}
          <span className="font-mono">stranger@roastline.local</span> / <span className="font-mono">CafePass123!</span> to confirm zero friend picks leak.
        </p>
      </Card>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <Card className="p-5">
            <h2 className="text-sm font-semibold">Add a friend</h2>
            <form onSubmit={sendRequest} className="mt-3 flex gap-2">
              <div className="flex-1">
                <Label htmlFor="friend-handle" className="sr-only">
                  Handle or email
                </Label>
                <Input
                  id="friend-handle"
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value)}
                  placeholder="@rohan or email"
                  required
                />
              </div>
              <Button type="submit" disabled={sending}>
                <UserPlus className="h-4 w-4" /> Send
              </Button>
            </form>
          </Card>

          {incoming.length > 0 ? (
            <Card className="p-5">
              <h2 className="text-sm font-semibold">Incoming requests</h2>
              <div className="mt-3 space-y-2">
                {incoming.map((p) => (
                  <div
                    key={p.friendshipId}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold">{p.name}</p>
                      <p className="font-mono text-muted-foreground">@{p.handle}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <Button size="sm" onClick={() => void respond(p.friendshipId, "accept")}>
                        <Check className="h-3.5 w-3.5" /> Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void respond(p.friendshipId, "decline")}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 text-sm font-semibold">
                <Users className="h-4 w-4 text-accent" /> Accepted friends
              </h2>
              <Badge variant="outline">{accepted.length}</Badge>
            </div>
            <div className="mt-3 space-y-2">
              {accepted.length === 0 ? (
                <p className="text-xs text-muted-foreground">No accepted friends yet.</p>
              ) : (
                accepted.map((p) => (
                  <div
                    key={p.friendshipId}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{p.name}</p>
                      <p className="font-mono text-muted-foreground">@{p.handle}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${p.name}`}
                      onClick={() => void removeFriend(p.friendshipId)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </div>
                ))
              )}
            </div>

            {outgoing.length > 0 ? (
              <div className="mt-4 border-t border-border pt-3">
                <p className="text-xs font-medium text-muted-foreground">Pending sent</p>
                <div className="mt-2 space-y-1.5">
                  {outgoing.map((p) => (
                    <div
                      key={p.friendshipId}
                      className="flex items-center justify-between text-xs text-muted-foreground"
                    >
                      <span>
                        {p.name} (<span className="font-mono">@{p.handle}</span>)
                      </span>
                      <button
                        type="button"
                        onClick={() => void removeFriend(p.friendshipId)}
                        className="text-xs text-danger hover:underline cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>
        </div>

        <Card className="p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Visible recommendations feed</h2>
            <Badge variant="accent">{recs.length} visible</Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Includes your own notes plus FRIENDS-scoped notes from accepted friends only.
          </p>

          <div className="mt-4 divide-y divide-border">
            {recs.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No recommendations visible to your account yet.
              </p>
            ) : (
              recs.map((rec) => (
                <div key={rec.id} className="py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/cafes/${rec.cafe.slug}`}
                      className="text-sm font-semibold text-foreground hover:text-accent hover:underline"
                    >
                      {rec.cafe.name}
                    </Link>
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-mono text-muted-foreground">
                        @{rec.authorHandle}
                      </span>
                      {rec.visibility === "PRIVATE" ? (
                        <Badge variant="amber">Private</Badge>
                      ) : null}
                      {rec.isOwn ? <Badge variant="outline">You</Badge> : null}
                    </div>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{rec.cafe.neighborhood}</p>
                  <p className="mt-1.5 text-sm text-foreground">{rec.note}</p>
                  {rec.recommendedFor.length > 0 ? (
                    <div className="mt-2 flex gap-1.5">
                      {rec.recommendedFor.map((t) => (
                        <Badge key={t} variant="accent">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
