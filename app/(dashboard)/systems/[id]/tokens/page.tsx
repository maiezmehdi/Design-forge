"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Download } from "lucide-react";
import { SystemHeader, SystemNotFound } from "@/components/system-header";
import { TokenEditor } from "@/components/token-editor";
import { ExportDialog } from "@/components/export-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDesignSystem } from "@/hooks/use-design-system";
import type { DesignTokens } from "@/lib/types";

export default function TokensPage() {
  const { id } = useParams<{ id: string }>();
  const { system, ready, update } = useDesignSystem(id);
  const [draft, setDraft] = useState<DesignTokens | null>(null);

  if (!ready) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <Skeleton className="h-[60svh]" />
      </div>
    );
  }
  if (!system) return <SystemNotFound />;

  const tokens = draft ?? system.tokens;

  const handleChange = (next: DesignTokens) => {
    setDraft(next);
    update(system.id, { tokens: next });
  };

  return (
    <div>
      <SystemHeader system={system} />
      <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Token editor</h2>
            <p className="text-sm text-muted-foreground">
              Edit any token — changes auto-save to this system.
            </p>
          </div>
          <ExportDialog
            system={{ ...system, tokens }}
            trigger={
              <Button variant="secondary">
                <Download className="size-4" />
                Export
              </Button>
            }
          />
        </div>
        <TokenEditor tokens={tokens} onChange={handleChange} />
      </div>
    </div>
  );
}
