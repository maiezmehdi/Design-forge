"use client";

import { useState } from "react";
import { Shapes as Figma, Link2, Unlink, UploadCloud, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFigmaSync } from "@/hooks/use-figma-sync";
import { countFigmaVariables } from "@/lib/figma-mcp";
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
  const { status, pushing, connect, disconnect, push } = useFigmaSync({
    connected: Boolean(system.figma_file_id),
    fileId: system.figma_file_id,
    fileName: system.figma_file_id ? "Connected file" : undefined,
    lastSync: system.figma_synced_at,
    pendingChanges: countFigmaVariables(system.tokens),
  });
  const [fileInput, setFileInput] = useState(system.figma_file_id ?? "");

  const variableCount = countFigmaVariables(system.tokens);

  const handlePush = async () => {
    try {
      const res = await push(system.tokens);
      const at = new Date().toISOString();
      onSynced?.(status.fileId!, at);
      toast({
        variant: "success",
        title: "Pushed to Figma",
        description: `${res?.pushed ?? variableCount} variables synced${res?.mocked ? " (mock mode)" : ""}.`,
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

            <div className="rounded-lg border border-border bg-background/40 px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="size-2 rounded-full bg-warning" />
                {variableCount} tokens changed since last push
              </div>
            </div>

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
          Tokens map to Figma collections: Primitives, Semantics, Components — with
          Light/Dark modes. Rate-limited to 1 push / 2s.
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
