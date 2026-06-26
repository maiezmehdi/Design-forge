"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Download, Palette, Component, Shapes as Figma, ArrowRight } from "lucide-react";
import { SystemHeader, SystemNotFound } from "@/components/system-header";
import { TokenPreview } from "@/components/token-preview";
import { ExportDialog } from "@/components/export-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDesignSystem } from "@/hooks/use-design-system";
import { countTokens } from "@/lib/tokens";

export default function SystemOverviewPage() {
  const { id } = useParams<{ id: string }>();
  const { system, ready } = useDesignSystem(id);

  if (!ready) return <LoadingState />;
  if (!system) return <SystemNotFound />;

  const base = `/systems/${system.id}`;

  return (
    <div>
      <SystemHeader system={system} />
      <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div className="grid grid-cols-3 gap-3">
            <Metric label="Tokens" value={String(countTokens(system.tokens))} />
            <Metric label="Tone" value={system.brief.tone} capitalize />
            <Metric
              label="Created"
              value={new Date(system.created_at).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })}
            />
          </div>
          <div className="flex gap-2">
            <ExportDialog
              system={system}
              trigger={
                <Button variant="secondary">
                  <Download className="size-4" />
                  Export
                </Button>
              }
            />
            <Button asChild>
              <Link href={`${base}/tokens`}>
                Edit tokens
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="mb-8 grid gap-3 sm:grid-cols-3">
          <QuickLink href={`${base}/tokens`} icon={Palette} title="Tokens" desc="Edit colors, type & spacing" />
          <QuickLink href={`${base}/components`} icon={Component} title="Components" desc="AI-written documentation" />
          <QuickLink href={`${base}/figma`} icon={Figma} title="Figma" desc="Push variables to Figma" />
        </div>

        <TokenPreview tokens={system.tokens} />
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  capitalize,
}: {
  label: string;
  value: string;
  capitalize?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface/40 px-4 py-2.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-base font-semibold ${capitalize ? "capitalize" : ""}`}>{value}</p>
    </div>
  );
}

function QuickLink({
  href,
  icon: Icon,
  title,
  desc,
}: {
  href: string;
  icon: typeof Palette;
  title: string;
  desc: string;
}) {
  return (
    <Link href={href} className="group">
      <Card className="transition-all hover:border-border-strong hover:bg-surface">
        <CardContent className="flex items-center gap-3 p-4">
          <div className="grid size-10 place-items-center rounded-lg bg-accent-muted">
            <Icon className="size-[18px] text-primary" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">{title}</p>
            <p className="text-xs text-muted-foreground">{desc}</p>
          </div>
          <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </CardContent>
      </Card>
    </Link>
  );
}

function LoadingState() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
      <Skeleton className="mb-6 h-16 w-64" />
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
      <Skeleton className="mt-6 h-64" />
    </div>
  );
}
