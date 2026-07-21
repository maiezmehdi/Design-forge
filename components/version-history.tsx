"use client";

import { useEffect, useRef, useState } from "react";
import {
  History,
  Save,
  RotateCcw,
  ChevronDown,
  Loader2,
  Check,
  Plus,
  Pencil,
  Minus,
} from "lucide-react";
import { SystemHeader, SystemNotFound } from "@/components/system-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useDesignSystem } from "@/hooks/use-design-system";
import { useTokenVersions } from "@/hooks/use-token-versions";
import { diffTokens, summarizeChanges, countTokens } from "@/lib/tokens";
import { timeAgo, cn } from "@/lib/utils";
import type { TokenChange, TokenVersion } from "@/lib/types";

export function VersionHistory({ systemId }: { systemId: string }) {
  const { system, ready, update } = useDesignSystem(systemId);
  const { versions, ready: versionsReady, snapshot } =
    useTokenVersions(systemId);
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const seededRef = useRef(false);

  // Seed an initial baseline version (v1) the first time a system is opened
  // so history always starts from a known point.
  useEffect(() => {
    if (!ready || !versionsReady || !system) return;
    if (versions.length === 0 && !seededRef.current) {
      seededRef.current = true;
      snapshot(system.tokens, "Initial version.");
    }
  }, [ready, versionsReady, system, versions.length, snapshot]);

  if (!ready || !versionsReady) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <Skeleton className="h-80" />
      </div>
    );
  }
  if (!system) return <SystemNotFound />;

  const latest = versions[0];
  const unsaved = latest ? diffTokens(latest.tokens, system.tokens) : [];
  const hasUnsaved = unsaved.length > 0;

  const save = async () => {
    if (!hasUnsaved || !latest) return;
    setSaving(true);
    let changelog = summarizeChanges(unsaved);
    try {
      const res = await fetch("/api/changelog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prev: latest.tokens, next: system.tokens }),
      });
      if (res.ok) {
        const data = (await res.json()) as { changelog?: string };
        if (data.changelog) changelog = data.changelog;
      }
    } catch {
      /* fall back to local summary */
    }
    snapshot(system.tokens, changelog);
    setSaving(false);
    toast({ variant: "success", title: "Version saved", description: changelog });
  };

  const restore = (v: TokenVersion) => {
    update(system.id, { tokens: v.tokens });
    setExpanded(null);
    toast({
      variant: "success",
      title: `Restored v${v.version}`,
      description: "Save a version to record this state in history.",
    });
  };

  return (
    <div>
      <SystemHeader system={system} />
      <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Version history</h2>
            <p className="text-sm text-muted-foreground">
              Snapshots of this system&apos;s tokens. Save a version, then
              restore any point in time.
            </p>
          </div>
          <Button onClick={save} disabled={!hasUnsaved || saving}>
            {saving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            {saving ? "Saving…" : "Save version"}
          </Button>
        </div>

        {hasUnsaved ? (
          <Card className="mb-6 border-[color:var(--warning)]/40 bg-[color:var(--warning)]/5">
            <CardContent className="flex items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-2.5">
                <Pencil className="size-4 text-[color:var(--warning)]" />
                <p className="text-sm">
                  <span className="font-medium">Unsaved changes</span>
                  <span className="text-muted-foreground">
                    {" "}
                    — {summarizeChanges(unsaved)}
                  </span>
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="mb-6 border-[color:var(--success)]/30 bg-[color:var(--success)]/5">
            <CardContent className="flex items-center gap-2.5 p-4">
              <Check className="size-4 text-[color:var(--success)]" />
              <p className="text-sm text-muted-foreground">
                Current tokens match version {latest?.version ?? 1}. No unsaved
                changes.
              </p>
            </CardContent>
          </Card>
        )}

        <ol className="relative flex flex-col">
          {versions.map((v, i) => {
            const older = versions[i + 1];
            const changes = older ? diffTokens(older.tokens, v.tokens) : [];
            const isCurrent =
              diffTokens(v.tokens, system.tokens).length === 0;
            const isOpen = expanded === v.id;
            const isLast = i === versions.length - 1;

            return (
              <li key={v.id} className="relative flex gap-4 pb-6 last:pb-0">
                {!isLast && (
                  <span
                    className="absolute left-[11px] top-6 h-full w-px bg-border"
                    aria-hidden
                  />
                )}
                <span
                  className={cn(
                    "relative z-10 mt-1 grid size-6 shrink-0 place-items-center rounded-full ring-4 ring-background",
                    isCurrent
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground",
                  )}
                >
                  <History className="size-3" />
                </span>

                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">v{v.version}</span>
                    {isCurrent && <Badge variant="success">Current</Badge>}
                    {i === 0 && !isCurrent && (
                      <Badge variant="neutral">Latest saved</Badge>
                    )}
                    <span
                      className="text-xs text-muted-foreground"
                      title={new Date(v.created_at).toLocaleString()}
                    >
                      {timeAgo(v.created_at)}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {v.changelog || summarizeChanges(changes)}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground/80">
                      {countTokens(v.tokens)} tokens
                    </span>
                    {changes.length > 0 && (
                      <button
                        onClick={() => setExpanded(isOpen ? null : v.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        {isOpen ? "Hide" : "View"} {changes.length} change
                        {changes.length === 1 ? "" : "s"}
                        <ChevronDown
                          className={cn(
                            "size-3 transition-transform",
                            isOpen && "rotate-180",
                          )}
                        />
                      </button>
                    )}
                    {!isCurrent && (
                      <button
                        onClick={() => restore(v)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                      >
                        <RotateCcw className="size-3" />
                        Restore
                      </button>
                    )}
                  </div>

                  {isOpen && changes.length > 0 && (
                    <ChangeList changes={changes} />
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

const CHANGE_META: Record<
  TokenChange["type"],
  { icon: typeof Plus; className: string; label: string }
> = {
  added: { icon: Plus, className: "text-[color:var(--success)]", label: "Added" },
  modified: {
    icon: Pencil,
    className: "text-[color:var(--warning)]",
    label: "Modified",
  },
  removed: { icon: Minus, className: "text-[color:var(--error)]", label: "Removed" },
};

function ChangeList({ changes }: { changes: TokenChange[] }) {
  const shown = changes.slice(0, 50);
  return (
    <div className="mt-3 overflow-hidden rounded-lg border border-border bg-background/40">
      <ul className="divide-y divide-border/60">
        {shown.map((c, idx) => {
          const meta = CHANGE_META[c.type];
          const Icon = meta.icon;
          return (
            <li key={idx} className="flex items-start gap-2.5 px-3 py-2">
              <Icon className={cn("mt-0.5 size-3.5 shrink-0", meta.className)} />
              <div className="min-w-0">
                <p className="truncate font-mono text-xs text-foreground">
                  {c.token}
                </p>
                <p className="text-xs text-muted-foreground">{c.description}</p>
              </div>
            </li>
          );
        })}
      </ul>
      {changes.length > shown.length && (
        <p className="border-t border-border/60 px-3 py-2 text-xs text-muted-foreground">
          +{changes.length - shown.length} more changes
        </p>
      )}
    </div>
  );
}
