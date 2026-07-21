"use client";

import { useCallback, useEffect, useState } from "react";
import type { DesignTokens, TokenVersion } from "@/lib/types";
import { uid } from "@/lib/utils";

const STORAGE_KEY = "designforge:versions:v1";

// All versions, keyed by design system id.
type Store = Record<string, TokenVersion[]>;

function loadAll(): Store {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Store;
  } catch {
    /* ignore */
  }
  return {};
}

function persist(store: Store) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* ignore */
  }
}

/**
 * Local-first version history for a single design system. Versions are
 * immutable token snapshots, stored newest-first. Mirrors the intended
 * `token_versions` Supabase table; swap the read/write calls once the DB
 * is wired.
 */
export function useTokenVersions(systemId: string | undefined) {
  const [versions, setVersions] = useState<TokenVersion[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const list = systemId ? (loadAll()[systemId] ?? []) : [];
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVersions(list);
    setReady(true);
  }, [systemId]);

  const snapshot = useCallback(
    (tokens: DesignTokens, changelog: string): TokenVersion | undefined => {
      if (!systemId) return undefined;
      const entry: TokenVersion = {
        id: uid("ver"),
        design_system_id: systemId,
        tokens,
        changelog,
        version: 0, // assigned below from current head
        created_at: new Date().toISOString(),
      };
      setVersions((prev) => {
        entry.version = (prev[0]?.version ?? 0) + 1;
        const next = [entry, ...prev];
        const all = loadAll();
        all[systemId] = next;
        persist(all);
        return next;
      });
      return entry;
    },
    [systemId],
  );

  const remove = useCallback(
    (versionId: string) => {
      if (!systemId) return;
      setVersions((prev) => {
        const next = prev.filter((v) => v.id !== versionId);
        const all = loadAll();
        all[systemId] = next;
        persist(all);
        return next;
      });
    },
    [systemId],
  );

  return { versions, ready, snapshot, remove };
}
