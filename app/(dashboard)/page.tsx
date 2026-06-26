"use client";

import Link from "next/link";
import { Plus, Sparkles, Palette, Clock, ArrowUpRight, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDesignSystems } from "@/hooks/use-design-system";
import { countTokens } from "@/lib/tokens";
import type { DesignSystem } from "@/lib/types";

export default function DashboardPage() {
  const { systems, ready } = useDesignSystems();

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Welcome back</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Your design systems
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            From a brand brief to a documented, token-driven system in minutes.
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/new">
            <Plus className="size-4" />
            New design system
          </Link>
        </Button>
      </header>

      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={Layers} label="Systems" value={ready ? String(systems.length) : "—"} />
        <StatCard
          icon={Palette}
          label="Total tokens"
          value={ready ? String(systems.reduce((n, s) => n + countTokens(s.tokens), 0)) : "—"}
        />
        <StatCard icon={Sparkles} label="Avg. build" value="<30s" />
        <StatCard icon={Clock} label="Synced" value={String(systems.filter((s) => s.figma_synced_at).length)} />
      </div>

      {!ready ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : systems.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {systems.map((s) => (
            <SystemCard key={s.id} system={s} />
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Layers;
  label: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="grid size-10 place-items-center rounded-lg bg-accent-muted">
          <Icon className="size-[18px] text-primary" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-xl font-semibold tracking-tight">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function SystemCard({ system }: { system: DesignSystem }) {
  const primary = system.brief.colors.primary;
  const accent = system.brief.colors.accent ?? primary;
  const tokenCount = countTokens(system.tokens);

  return (
    <Link href={`/systems/${system.id}`} className="group">
      <Card className="h-full transition-all hover:border-border-strong hover:bg-surface">
        <div
          className="h-20 rounded-t-xl"
          style={{ background: `linear-gradient(120deg, ${primary}, ${accent})` }}
        />
        <CardContent className="p-5">
          <div className="-mt-9 mb-3 flex items-end justify-between">
            <span
              className="size-12 rounded-xl border-4 border-surface ring-1 ring-inset ring-white/10"
              style={{ background: primary }}
            />
            <ArrowUpRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold tracking-tight">{system.name}</h3>
            {system.industry && (
              <Badge variant="neutral" className="capitalize">
                {system.industry}
              </Badge>
            )}
          </div>
          <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
            <span className="capitalize">{system.brief.tone}</span>
            <span>·</span>
            <span>{tokenCount} tokens</span>
            {system.figma_synced_at && (
              <>
                <span>·</span>
                <span className="text-[color:var(--success)]">Synced</span>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function EmptyState() {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
        <div className="grid size-14 place-items-center rounded-2xl bg-accent-muted">
          <Sparkles className="size-6 text-primary" />
        </div>
        <div>
          <h3 className="text-lg font-semibold">No design systems yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first system from a brand brief.
          </p>
        </div>
        <Button asChild>
          <Link href="/new">
            <Plus className="size-4" />
            Create design system
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
