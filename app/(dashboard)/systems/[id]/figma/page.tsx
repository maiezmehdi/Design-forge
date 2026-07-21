"use client";

import { useParams } from "next/navigation";
import { SystemHeader, SystemNotFound } from "@/components/system-header";
import { FigmaSyncPanel } from "@/components/figma-sync-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDesignSystem } from "@/hooks/use-design-system";

export default function FigmaPage() {
  const { id } = useParams<{ id: string }>();
  const { system, ready, update } = useDesignSystem(id);

  if (!ready) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
        <Skeleton className="h-96" />
      </div>
    );
  }
  if (!system) return <SystemNotFound />;

  return (
    <div>
      <SystemHeader system={system} />
      <div className="mx-auto w-full max-w-4xl px-5 py-8 sm:px-8">
        <h2 className="mb-6 text-lg font-semibold tracking-tight">Figma sync</h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <FigmaSyncPanel
            system={system}
            onSynced={(fileId, at) =>
              update(system.id, { figma_file_id: fileId, figma_synced_at: at })
            }
          />
          <Card>
            <CardHeader>
              <CardTitle>How sync works</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 text-sm text-muted-foreground">
              <Step n={1} title="Connect a file" body="Paste a Figma file ID to link this system." />
              <Step n={2} title="Map to variables" body="Every token becomes a Figma Variable across 8 collections — Primitives, Semantics, Components, Typography, Spacing, Radius, Elevation & Z-Index — each carrying its description as a comment." />
              <Step n={3} title="Push" body="Semantic colors alias primitives; Light/Dark modes sync together. Pushes are rate-limited to 1 / 2s." />
              <p className="rounded-lg border border-border bg-secondary/30 p-3 text-xs">
                No FIGMA_API_KEY is set, so pushes run in mock mode — the full
                mapping is computed and counted without hitting Figma.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Step({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <div className="flex gap-3">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-muted text-xs font-semibold text-primary">
        {n}
      </span>
      <div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs">{body}</p>
      </div>
    </div>
  );
}
