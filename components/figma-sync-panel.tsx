"use client";

import Link from "next/link";
import { useState } from "react";
import { Shapes as Figma, Link2, Unlink, UploadCloud, Loader2, CheckCircle2, AlertTriangle, Link as LinkIcon, MessageSquareText, Layers, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFigmaSync } from "@/hooks/use-figma-sync";
import { useIntegrations } from "@/hooks/use-integrations";
import { countFigmaVariables, figmaPushSummary } from "@/lib/figma-mcp";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { DesignSystem } from "@/lib/types";

export function FigmaSyncPanel({
  system,
  onSynced,
}: {
  system: DesignSystem;
  onSynced?: (fileId: string, at: string) => void;
}) {
  const { toast } = useToast();
  const { integrations } = useIntegrations();
  const figmaKey = integrations.figmaApiKey;
  const { status, pushing, connect, disconnect, push } = useFigmaSync({
    connected: Boolean(system.figma_file_id),
    fileId: system.figma_file_id,
    fileName: system.figma_file_id ? "Connected file" : undefined,
    lastSync: system.figma_synced_at,
    pendingChanges: countFigmaVariables(system.tokens),
  });
  const [fileInput, setFileInput] = useState(system.figma_file_id ?? "");

  const summary = figmaPushSummary(system.tokens, system.brief.darkMode);
  const variableCount = summary.totalVariables;

  const handlePush = async () => {
    try {
      const res = await push(system.tokens, system.brief.darkMode, figmaKey);
      const at = new Date().toISOString();
      onSynced?.(status.fileId!, at);
      toast({
        variant: "success",
        title: "Pushed to Figma",
        description: `${res?.pushed ?? variableCount} variables across ${summary.collections.length} collections${res?.mocked ? " (mock mode)" : ""}.`,
      });
    } catch (e) {
      toast({ variant: "error", title: "Push failed", description: (e as Error).message });
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Figma className="size-4 text-primary" />
          Figma sync
        </CardTitle>
        <StatusBadge connected={status.connected} />
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {!status.connected ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="figma-file">Figma file ID</Label>
              <Input
                id="figma-file"
                placeholder="e.g. AbC123dEf456"
                value={fileInput}
                onChange={(e) => setFileInput(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Found in the file URL: figma.com/design/<span className="text-foreground">FILE_ID</span>/…
              </p>
            </div>
            <Button
              onClick={() => {
                if (!fileInput.trim()) return;
                connect(fileInput.trim(), "Connected file");
                toast({ variant: "info", title: "Figma file linked" });
              }}
              disabled={!fileInput.trim()}
            >
              <Link2 className="size-4" />
              Connect file
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/30 p-3.5">
              <div className="flex items-center gap-3">
                <div className="grid size-9 place-items-center rounded-lg bg-accent-muted">
                  <Figma className="size-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium">{status.fileName ?? "Figma file"}</p>
                  <p className="font-mono text-xs text-muted-foreground">{status.fileId}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  disconnect();
                  setFileInput("");
                }}
              >
                <Unlink className="size-4" />
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Stat label="Variables to push" value={String(variableCount)} />
              <Stat
                label="Last sync"
                value={
                  status.lastSync
                    ? new Date(status.lastSync).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "Never"
                }
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge variant="neutral">
                <Layers className="size-3" /> {summary.collections.length} collections
              </Badge>
              <Badge variant="neutral">{summary.modes.join(" + ")} mode{summary.modes.length > 1 ? "s" : ""}</Badge>
              <Badge variant="neutral">
                <LinkIcon className="size-3" /> {summary.aliasCount} aliases
              </Badge>
              <Badge variant="neutral">
                <MessageSquareText className="size-3" /> {summary.withDescriptions} described
              </Badge>
            </div>

            <div className="overflow-hidden rounded-lg border border-border bg-background/40">
              <ul className="divide-y divide-border/60">
                {summary.collections.map((c) => (
                  <li
                    key={c.name}
                    className="flex items-center justify-between px-3.5 py-2 text-xs"
                  >
                    <span className="font-medium text-foreground">{c.name}</span>
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <span>{c.modes.join(" / ")}</span>
                      <span className="tabular-nums">{c.variables}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {figmaKey ? (
              <div className="flex items-center gap-2 rounded-lg border border-[color:var(--success)]/30 bg-[color:var(--success)]/5 px-3.5 py-2.5 text-xs">
                <KeyRound className="size-3.5 text-[color:var(--success)]" />
                <span className="text-muted-foreground">
                  Live push using your Figma key from Settings.
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary/30 px-3.5 py-2.5 text-xs">
                <KeyRound className="size-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">
                  No Figma key — pushes run in mock mode.{" "}
                  <Link href="/settings" className="font-medium text-primary hover:underline">
                    Add one in Settings
                  </Link>
                  .
                </span>
              </div>
            )}

            <Button onClick={handlePush} disabled={pushing}>
              {pushing ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <UploadCloud className="size-4" />
              )}
              {pushing ? "Pushing…" : `Push ${variableCount} variables to Figma`}
            </Button>

            {status.error && (
              <p className="flex items-center gap-1.5 text-xs text-error">
                <AlertTriangle className="size-3.5" />
                {status.error}
              </p>
            )}
          </>
        )}

        <p className="text-xs text-muted-foreground">
          Every token maps to a Figma Variable — colors, typography, spacing,
          radius, elevation & z-index — carrying its DTCG description as the
          variable comment. Semantic colors alias primitives; Light/Dark modes
          included. Rate-limited to 1 push / 2s.
        </p>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ connected }: { connected: boolean }) {
  return connected ? (
    <Badge variant="success">
      <CheckCircle2 className="size-3" /> Connected
    </Badge>
  ) : (
    <Badge variant="neutral">Disconnected</Badge>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={cn("rounded-lg border border-border bg-secondary/20 p-3")}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-lg font-semibold tracking-tight">{value}</p>
    </div>
  );
}
