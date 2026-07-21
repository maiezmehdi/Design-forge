"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Save } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { FontPicker } from "@/components/font-picker";
import { loadGoogleFonts } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import type { DesignTokens, DTCGToken } from "@/lib/types";

interface FlatEntry {
  path: string[];
  key: string;
  token: DTCGToken;
}

function collect(tokens: DesignTokens): Record<string, FlatEntry[]> {
  const groups: Record<string, FlatEntry[]> = {};
  const walk = (obj: Record<string, unknown>, path: string[]) => {
    for (const [k, v] of Object.entries(obj)) {
      if (v && typeof v === "object" && "$value" in v) {
        const groupKey = path.join(" / ") || "root";
        (groups[groupKey] ||= []).push({ path: [...path, k], key: k, token: v as DTCGToken });
      } else if (v && typeof v === "object") {
        walk(v as Record<string, unknown>, [...path, k]);
      }
    }
  };
  walk(tokens as unknown as Record<string, unknown>, []);
  return groups;
}

function setAtPath(tokens: DesignTokens, path: string[], value: string | number): DesignTokens {
  // Immutable deep update.
  const clone = structuredClone(tokens) as unknown as Record<string, unknown>;
  let node = clone;
  for (let i = 0; i < path.length - 1; i++) {
    node = node[path[i]] as Record<string, unknown>;
  }
  const leaf = node[path[path.length - 1]] as DTCGToken;
  leaf.$value = value;
  return clone as unknown as DesignTokens;
}

export function TokenEditor({
  tokens,
  onChange,
}: {
  tokens: DesignTokens;
  onChange: (next: DesignTokens) => void;
}) {
  const groups = useMemo(() => collect(tokens), [tokens]);
  const groupNames = Object.keys(groups);
  const [active, setActive] = useState(groupNames[0]);
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load the active typefaces so the picker and previews render in them.
  useEffect(() => {
    loadGoogleFonts([
      String(tokens.typography.fontFamily.heading.$value),
      String(tokens.typography.fontFamily.body.$value),
      String(tokens.typography.fontFamily.mono.$value),
    ]);
  }, [tokens]);

  // Debounced auto-save indicator.
  const commit = (path: string[], value: string | number) => {
    onChange(setAtPath(tokens, path, value));
    setSaved(false);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaved(true), 500);
  };

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const entries = groups[active] ?? [];

  return (
    <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
      {/* Tree navigator */}
      <nav className="flex max-h-[70svh] flex-col gap-0.5 overflow-y-auto rounded-xl border border-border bg-surface/40 p-2">
        {groupNames.map((name) => (
          <button
            key={name}
            onClick={() => setActive(name)}
            className={cn(
              "flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors",
              active === name
                ? "bg-accent-muted text-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <span className="truncate capitalize">{name}</span>
            <ChevronRight className="size-3.5 shrink-0 opacity-50" />
          </button>
        ))}
      </nav>

      {/* Detail editor */}
      <div className="rounded-xl border border-border bg-surface/40 p-4">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold capitalize">{active}</h3>
          <Badge variant={saved ? "success" : "neutral"}>
            <Save className="size-3" />
            {saved ? "Saved" : "Auto-save"}
          </Badge>
        </div>
        <div className="flex flex-col gap-2.5">
          {entries.map((entry) => (
            <TokenRow key={entry.path.join(".")} entry={entry} onCommit={commit} />
          ))}
        </div>
      </div>
    </div>
  );
}

function TokenRow({
  entry,
  onCommit,
}: {
  entry: FlatEntry;
  onCommit: (path: string[], value: string | number) => void;
}) {
  const isColor = entry.token.$type === "color";
  const isNumber = entry.token.$type === "number";
  const isFont = entry.token.$type === "fontFamily";
  const [value, setValue] = useState(String(entry.token.$value));

  // Re-sync the input when the underlying token changes externally.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setValue(String(entry.token.$value)), [entry.token.$value]);

  const handle = (v: string) => {
    setValue(v);
    onCommit(entry.path, isNumber ? Number(v) || 0 : v);
  };

  if (isFont) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-border bg-background/30 p-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium">{entry.key}</p>
          {entry.token.$description && (
            <p className="truncate text-[11px] text-muted-foreground">
              {entry.token.$description}
            </p>
          )}
        </div>
        <div className="w-52 shrink-0">
          <FontPicker value={value} onChange={(stack) => handle(stack)} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-background/30 p-2.5">
      {isColor && (
        <div className="relative size-9 shrink-0 overflow-hidden rounded-md ring-1 ring-inset ring-black/5">
          <div className="size-full" style={{ background: value }} />
          <input
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000"}
            onChange={(e) => handle(e.target.value.toUpperCase())}
            className="absolute inset-0 cursor-pointer opacity-0"
            aria-label={`${entry.key} color`}
          />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium">{entry.key}</p>
        {entry.token.$description && (
          <p className="truncate text-[11px] text-muted-foreground">
            {entry.token.$description}
          </p>
        )}
      </div>
      <Input
        value={value}
        onChange={(e) => handle(e.target.value)}
        className={cn("h-8 w-32 font-mono text-xs", isColor && "uppercase")}
      />
    </div>
  );
}
