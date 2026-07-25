"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { DesignSystem } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

export function SystemHeader({ system }: { system: DesignSystem }) {
  const pathname = usePathname();
  const base = `/systems/${system.id}`;
  const tabs = [
    { href: base, label: "Overview" },
    { href: `${base}/tokens`, label: "Tokens" },
    { href: `${base}/components`, label: "Components" },
    { href: `${base}/handoff`, label: "Handoff" },
    { href: `${base}/history`, label: "History" },
    { href: `${base}/figma`, label: "Figma" },
  ];

  const primary = system.brief.colors.primary;
  const accent = system.brief.colors.accent ?? primary;

  return (
    <div className="border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-5 pt-8 sm:px-8">
        <div className="flex items-center gap-4">
          <span
            className="size-12 shrink-0 rounded-xl ring-1 ring-inset ring-black/5"
            style={{ background: `linear-gradient(135deg, ${primary}, ${accent})` }}
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                {system.name}
              </h1>
              {system.industry && (
                <Badge variant="neutral" className="capitalize">
                  {system.industry}
                </Badge>
              )}
              {system.figma_synced_at && <Badge variant="success">Figma synced</Badge>}
            </div>
            <p className="text-sm text-muted-foreground capitalize">
              {system.brief.tone} tone · {system.brief.darkMode ? "light + dark" : "light"} mode
            </p>
          </div>
        </div>

        <nav className="mt-6 flex gap-1 overflow-x-auto print:hidden">
          {tabs.map((tab) => {
            const active =
              tab.href === base ? pathname === base : pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "relative whitespace-nowrap px-3.5 py-2.5 text-sm font-medium transition-colors",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
                {active && (
                  <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export function SystemNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-5 py-24 text-center">
      <h1 className="text-xl font-semibold">System not found</h1>
      <p className="text-sm text-muted-foreground">
        This design system doesn&apos;t exist or was removed.
      </p>
      <Link href="/" className="text-sm font-medium text-primary hover:underline">
        ← Back to dashboard
      </Link>
    </div>
  );
}
