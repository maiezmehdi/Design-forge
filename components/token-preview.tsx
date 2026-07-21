"use client";

import { useEffect, useMemo } from "react";
import { wcagLevel } from "@/lib/color";
import { auditContrast } from "@/lib/generator";
import { loadGoogleFonts, primaryFamily } from "@/lib/fonts";
import { Badge } from "@/components/ui/badge";
import type { DesignTokens, DTCGToken, TokenGroup } from "@/lib/types";

function val(t: DTCGToken): string {
  return String(t.$value);
}

function ScaleRow({ label, group }: { label: string; group: TokenGroup }) {
  const entries = Object.entries(group);
  return (
    <div>
      <p className="mb-2 text-xs font-medium capitalize text-muted-foreground">{label}</p>
      <div className="flex overflow-hidden rounded-lg ring-1 ring-inset ring-black/5">
        {entries.map(([name, token]) => (
          <div key={name} className="group relative flex-1">
            <div className="h-12 w-full" style={{ background: val(token) }} />
            <div className="pointer-events-none absolute inset-x-0 bottom-full mb-1 hidden justify-center group-hover:flex">
              <span className="rounded bg-popover px-1.5 py-0.5 text-[10px] font-mono text-popover-foreground shadow">
                {val(token)}
              </span>
            </div>
            <span className="block py-1 text-center text-[10px] text-muted-foreground">
              {name.split("-").pop()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SemanticSwatch({ name, token }: { name: string; token: DTCGToken }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-surface/40 p-2.5">
      <span
        className="size-9 shrink-0 rounded-md ring-1 ring-inset ring-black/5"
        style={{ background: val(token) }}
      />
      <div className="min-w-0">
        <p className="truncate text-xs font-medium">{name}</p>
        <p className="truncate font-mono text-[11px] uppercase text-muted-foreground">
          {val(token)}
        </p>
      </div>
    </div>
  );
}

export function TokenPreview({ tokens }: { tokens: DesignTokens }) {
  const audit = useMemo(() => auditContrast(tokens), [tokens]);

  const primitiveScales = useMemo(() => {
    const groups: Record<string, TokenGroup> = { brand: {}, accent: {}, neutral: {} };
    for (const [key, token] of Object.entries(tokens.color.primitive)) {
      const prefix = key.split("-")[0];
      if (groups[prefix]) groups[prefix][key] = token;
    }
    return groups;
  }, [tokens]);

  const fontSizes = Object.entries(tokens.typography.fontSize);
  const headingFamily = val(tokens.typography.fontFamily.heading);
  const bodyFamily = val(tokens.typography.fontFamily.body);
  const monoFamily = val(tokens.typography.fontFamily.mono);

  // Load the system's typefaces so the specimen renders in them.
  useEffect(() => {
    loadGoogleFonts([headingFamily, bodyFamily, monoFamily]);
  }, [headingFamily, bodyFamily, monoFamily]);

  return (
    <div className="flex flex-col gap-8">
      {/* Contrast audit */}
      <div className="flex flex-wrap gap-3">
        <AuditPill label="Text / background" ratio={audit.text} />
        <AuditPill label="Brand / on-brand" ratio={audit.brand} />
      </div>

      {/* Color primitives */}
      <section>
        <SectionTitle>Color primitives</SectionTitle>
        <div className="flex flex-col gap-4">
          {Object.entries(primitiveScales).map(([label, group]) =>
            Object.keys(group).length ? (
              <ScaleRow key={label} label={label} group={group} />
            ) : null,
          )}
        </div>
      </section>

      {/* Semantic colors */}
      <section>
        <SectionTitle>Semantic tokens</SectionTitle>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {Object.values(tokens.color.semantic).flatMap((group) =>
            Object.entries(group).map(([name, token]) => (
              <SemanticSwatch key={name} name={name} token={token} />
            )),
          )}
        </div>
      </section>

      {/* Typography */}
      <section>
        <SectionTitle>Typography</SectionTitle>
        <div className="mb-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <FontCard role="Heading" family={headingFamily} sample="Ag" />
          <FontCard role="Body" family={bodyFamily} sample="Ag" />
          <FontCard role="Mono" family={monoFamily} sample="{ }" />
        </div>
        <div className="flex flex-col divide-y divide-border rounded-xl border border-border bg-surface/40">
          {fontSizes
            .slice()
            .reverse()
            .map(([name, token]) => (
              <div key={name} className="flex items-baseline gap-4 px-4 py-3">
                <span className="w-12 shrink-0 font-mono text-[11px] text-muted-foreground">
                  {name}
                </span>
                <span
                  className="truncate text-foreground"
                  style={{ fontSize: val(token), fontFamily: headingFamily, lineHeight: 1.2 }}
                >
                  {tokens.typography.fontFamily.heading.$value
                    ? "The quick brown fox"
                    : "Aa"}
                </span>
                <span className="ml-auto shrink-0 font-mono text-[11px] text-muted-foreground">
                  {val(token)}
                </span>
              </div>
            ))}
        </div>
      </section>

      {/* Spacing + radius + shadow */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <SectionTitle>Radius</SectionTitle>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {Object.entries(tokens.borderRadius).map(([name, token]) => (
              <div key={name} className="flex flex-col items-center gap-2">
                <div
                  className="h-14 w-full border border-border-strong bg-accent-muted"
                  style={{ borderRadius: val(token) }}
                />
                <span className="text-[11px] text-muted-foreground">{name}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <SectionTitle>Elevation</SectionTitle>
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-5">
            {Object.entries(tokens.shadow).map(([name, token]) => (
              <div key={name} className="flex flex-col items-center gap-2">
                <div
                  className="grid h-14 w-full place-items-center rounded-lg bg-card text-[11px] text-muted-foreground"
                  style={{ boxShadow: val(token) }}
                >
                  {name}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Spacing grid */}
      <section>
        <SectionTitle>Spacing (4px grid)</SectionTitle>
        <div className="flex flex-col gap-1.5">
          {Object.entries(tokens.spacing)
            .filter(([k]) => ["1", "2", "4", "6", "8", "12", "16", "24"].includes(k))
            .map(([name, token]) => (
              <div key={name} className="flex items-center gap-3">
                <span className="w-8 font-mono text-[11px] text-muted-foreground">{name}</span>
                <div
                  className="h-3 rounded bg-gradient-to-r from-primary to-[#6d64f5]"
                  style={{ width: val(token) }}
                />
                <span className="font-mono text-[11px] text-muted-foreground">{val(token)}</span>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-3 text-sm font-semibold tracking-tight text-foreground">{children}</h3>
  );
}

function FontCard({
  role,
  family,
  sample,
}: {
  role: string;
  family: string;
  sample: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-surface/40 p-3">
      <span
        className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent-muted text-xl text-primary"
        style={{ fontFamily: family }}
      >
        {sample}
      </span>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
          {role}
        </p>
        <p className="truncate text-sm font-medium" style={{ fontFamily: family }}>
          {primaryFamily(family)}
        </p>
      </div>
    </div>
  );
}

function AuditPill({ label, ratio }: { label: string; ratio: number }) {
  const level = wcagLevel(ratio);
  const variant =
    level === "Fail" ? "error" : level === "AA Large" ? "warning" : "success";
  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-surface/40 px-3 py-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-mono text-xs font-medium">{ratio.toFixed(2)}:1</span>
      <Badge variant={variant as "error" | "warning" | "success"}>{level}</Badge>
    </div>
  );
}
