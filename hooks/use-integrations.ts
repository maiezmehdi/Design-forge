"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "designforge:integrations:v1";

export interface Integrations {
  figmaApiKey?: string;
}

function load(): Integrations {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Integrations;
  } catch {
    /* ignore */
  }
  return {};
}

function persist(value: Integrations) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

/** Synchronous read for non-React callers (e.g. building a request). */
export function getFigmaKey(): string | undefined {
  return load().figmaApiKey;
}

/**
 * Locally-stored integration credentials. Kept in the browser (this app is
 * local-first) and sent to same-origin API routes that proxy to the provider.
 */
export function useIntegrations() {
  const [integrations, setIntegrations] = useState<Integrations>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIntegrations(load());
    setReady(true);
  }, []);

  const setFigmaKey = useCallback((key: string) => {
    setIntegrations((prev) => {
      const next = { ...prev, figmaApiKey: key.trim() || undefined };
      persist(next);
      return next;
    });
  }, []);

  const clearFigmaKey = useCallback(() => setFigmaKey(""), [setFigmaKey]);

  return { integrations, ready, setFigmaKey, clearFigmaKey };
}
