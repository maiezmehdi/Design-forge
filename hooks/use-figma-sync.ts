"use client";

import { useCallback, useState } from "react";
import type { DesignTokens, FigmaSyncStatus } from "@/lib/types";
import type { PushSummary } from "@/lib/figma-mcp";

/** Figma sync state machine for the sync panel. */
export function useFigmaSync(initial?: Partial<FigmaSyncStatus>) {
  const [status, setStatus] = useState<FigmaSyncStatus>({
    connected: false,
    pendingChanges: 0,
    ...initial,
  });
  const [pushing, setPushing] = useState(false);

  const connect = useCallback((fileId: string, fileName?: string) => {
    setStatus((s) => ({ ...s, connected: true, fileId, fileName, error: undefined }));
  }, []);

  const disconnect = useCallback(() => {
    setStatus({ connected: false, pendingChanges: 0 });
  }, []);

  const push = useCallback(
    async (tokens: DesignTokens, darkMode = false, apiKey?: string) => {
      if (!status.fileId) return;
      setPushing(true);
      setStatus((s) => ({ ...s, error: undefined }));
      try {
        const res = await fetch("/api/figma/push", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(apiKey ? { "x-figma-token": apiKey } : {}),
          },
          body: JSON.stringify({ fileId: status.fileId, tokens, darkMode }),
        });
        if (!res.ok) throw new Error((await res.json()).error ?? "Push failed");
        const data = await res.json();
        setStatus((s) => ({
          ...s,
          lastSync: new Date().toISOString(),
          pendingChanges: 0,
          error: undefined,
        }));
        return data as {
          pushed: number;
          mocked: boolean;
          summary: PushSummary;
        };
      } catch (e) {
        setStatus((s) => ({ ...s, error: (e as Error).message }));
        throw e;
      } finally {
        setPushing(false);
      }
    },
    [status.fileId],
  );

  return { status, pushing, connect, disconnect, push, setStatus };
}
