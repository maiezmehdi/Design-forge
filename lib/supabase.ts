// Supabase clients (browser + server). These are configured lazily so the app
// builds and runs in environments where Supabase env vars are not yet set —
// the dashboard falls back to a local store (see hooks/use-design-system.ts).

import { createBrowserClient, createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function isSupabaseConfigured(): boolean {
  return Boolean(url && anonKey);
}

/** Browser-side client (singleton). Returns null if not configured. */
let _browser: SupabaseClient | null = null;
export function getBrowserSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!_browser) {
    _browser = createBrowserClient(url!, anonKey!);
  }
  return _browser;
}

/**
 * Server-side client. Pass a cookie adapter from `next/headers` at the call
 * site to keep this module free of server-only imports.
 */
export function getServerSupabase(cookieAdapter: {
  getAll: () => { name: string; value: string }[];
  setAll: (cookies: { name: string; value: string; options?: object }[]) => void;
}): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  return createServerClient(url!, anonKey!, {
    cookies: {
      getAll: cookieAdapter.getAll,
      setAll: cookieAdapter.setAll,
    },
  });
}
