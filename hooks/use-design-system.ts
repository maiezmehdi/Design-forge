"use client";

import { useCallback, useEffect, useState } from "react";
import { seedSampleSystems } from "@/lib/sample";
import type { DesignSystem } from "@/lib/types";

const STORAGE_KEY = "designforge:systems:v1";

function load(): DesignSystem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DesignSystem[];
  } catch {
    /* ignore */
  }
  const seeded = seedSampleSystems();
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
  } catch {
    /* ignore */
  }
  return seeded;
}

function persist(systems: DesignSystem[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(systems));
  } catch {
    /* ignore */
  }
}

/**
 * Local-first store for design systems. Backed by localStorage so the product
 * is fully usable without Supabase. Swap the read/write calls for Supabase
 * queries once auth + DB are wired.
 */
export function useDesignSystems() {
  const [systems, setSystems] = useState<DesignSystem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Hydrate from localStorage after mount (client-only external store).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSystems(load());
    setReady(true);
  }, []);

  const refresh = useCallback(() => setSystems(load()), []);

  const create = useCallback((system: DesignSystem) => {
    setSystems((prev) => {
      const next = [system, ...prev];
      persist(next);
      return next;
    });
  }, []);

  const update = useCallback((id: string, patch: Partial<DesignSystem>) => {
    setSystems((prev) => {
      const next = prev.map((s) =>
        s.id === id ? { ...s, ...patch, updated_at: new Date().toISOString() } : s,
      );
      persist(next);
      return next;
    });
  }, []);

  const remove = useCallback((id: string) => {
    setSystems((prev) => {
      const next = prev.filter((s) => s.id !== id);
      persist(next);
      return next;
    });
  }, []);

  return { systems, ready, create, update, remove, refresh };
}

export function useDesignSystem(id: string | undefined) {
  const { systems, ready, update } = useDesignSystems();
  const system = systems.find((s) => s.id === id);
  return { system, ready, update };
}
