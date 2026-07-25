"use client";

import { useState } from "react";
import {
  Copy,
  Check,
  Download,
  Printer,
  Pencil,
  Save,
  X,
  FileText,
} from "lucide-react";
import { SystemHeader, SystemNotFound } from "@/components/system-header";
import { TokenPreview } from "@/components/token-preview";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useDesignSystem } from "@/hooks/use-design-system";
import { systemToMarkdown } from "@/lib/handoff";
import { countTokens } from "@/lib/tokens";
import { slugify } from "@/lib/utils";
import type { ComponentDoc, TokenGroup } from "@/lib/types";

export function HandoffDoc({ systemId }: { systemId: string }) {
  const { system, ready, update } = useDesignSystem(systemId);
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [draft, setDraft] = useState("");

  if (!ready) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <Skeleton className="h-[70svh]" />
      </div>
    );
  }
  if (!system) return <SystemNotFound />;

  const docs = system.docs ? Object.values(system.docs) : [];

  const copyMd = async () => {
    try {
      await navigator.clipboard.writeText(systemToMarkdown(system));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast({ variant: "error", title: "Couldn't copy" });
    }
  };

  const downloadMd = () => {
    const blob = new Blob([systemToMarkdown(system)], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slugify(system.name)}-handoff.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ variant: "success", title: "Downloaded", description: a.download });
  };

  const startEdit = () => {
    setDraft(system.notes ?? "");
    setEditingNotes(true);
  };
  const saveNotes = () => {
    update(system.id, { notes: draft });
    setEditingNotes(false);
    toast({ variant: "success", title: "Notes saved" });
  };

  return (
    <div>
      <SystemHeader system={system} />

      {/* Export toolbar (hidden when printing) */}
      <div className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur print:hidden">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileText className="size-4 text-primary" />
            Handoff document
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={copyMd}>
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy Markdown"}
            </Button>
            <Button variant="secondary" size="sm" onClick={downloadMd}>
              <Download className="size-3.5" />
              .md
            </Button>
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="size-3.5" />
              Print / PDF
            </Button>
          </div>
        </div>
      </div>

      <article className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8">
        {/* Cover */}
        <header className="mb-8 border-b border-border pb-6">
          <h1 className="text-3xl font-semibold tracking-tight">{system.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Design system handoff
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {system.industry && (
              <Badge variant="neutral" className="capitalize">{system.industry}</Badge>
            )}
            <Badge variant="neutral" className="capitalize">{system.brief.tone} tone</Badge>
            <Badge variant="neutral">
              {system.brief.darkMode ? "Light + dark" : "Light"} mode
            </Badge>
            <Badge variant="neutral">{countTokens(system.tokens)} tokens</Badge>
            <Badge variant="neutral">{docs.length} documented components</Badge>
          </div>
        </header>

        {/* Overview / guidelines notes */}
        <section className="mb-10">
          <div className="mb-3 flex items-center justify-between">
            <SectionHeading>Overview &amp; guidelines</SectionHeading>
            {!editingNotes ? (
              <Button variant="ghost" size="sm" onClick={startEdit} className="print:hidden">
                <Pencil className="size-3.5" />
                {system.notes?.trim() ? "Edit" : "Add notes"}
              </Button>
            ) : (
              <div className="flex gap-1.5 print:hidden">
                <Button variant="ghost" size="sm" onClick={() => setEditingNotes(false)}>
                  <X className="size-3.5" />
                  Cancel
                </Button>
                <Button size="sm" onClick={saveNotes}>
                  <Save className="size-3.5" />
                  Save
                </Button>
              </div>
            )}
          </div>
          {editingNotes ? (
            <Textarea
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write handoff notes for developers — how to install tokens, naming conventions, do's and don'ts, links to Figma…"
              className="min-h-40"
            />
          ) : system.notes?.trim() ? (
            <div className="flex flex-col gap-3 text-sm leading-relaxed text-foreground/90">
              {system.notes.trim().split(/\n{2,}/).map((para, i) => (
                <p key={i} className="whitespace-pre-wrap">{para}</p>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border bg-surface/40 p-4 text-sm text-muted-foreground">
              No notes yet. Add implementation guidance, naming conventions, and
              anything a developer needs to consume this system.
            </p>
          )}
        </section>

        {/* Foundations (visual) */}
        <section className="mb-10">
          <SectionHeading className="mb-4">Foundations</SectionHeading>
          <TokenPreview tokens={system.tokens} />
        </section>

        {/* Extra token families */}
        <section className="mb-10">
          <SectionHeading className="mb-4">Border, opacity, layout &amp; motion</SectionHeading>
          <div className="grid gap-5 sm:grid-cols-2">
            <TokenTable title="Border width" group={system.tokens.borderWidth} />
            <TokenTable title="Opacity" group={system.tokens.opacity} />
            <TokenTable title="Breakpoints" group={system.tokens.breakpoint} />
            <TokenTable title="Duration" group={system.tokens.duration} />
            <TokenTable title="Easing" group={system.tokens.easing} />
            <TokenTable title="Z-index" group={system.tokens.zIndex} />
          </div>
        </section>

        {/* Components */}
        <section>
          <SectionHeading className="mb-4">Components</SectionHeading>
          {docs.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border bg-surface/40 p-4 text-sm text-muted-foreground">
              No component documentation yet. Generate it on the{" "}
              <a
                href={`/systems/${system.id}/components`}
                className="font-medium text-primary hover:underline"
              >
                Components
              </a>{" "}
              tab, then it appears here for handoff.
            </p>
          ) : (
            <div className="flex flex-col gap-8">
              {docs.map((doc) => (
                <HandoffComponent key={doc.name} doc={doc} />
              ))}
            </div>
          )}
        </section>

        <footer className="mt-12 border-t border-border pt-4 text-xs text-muted-foreground">
          Generated with Zenith Foundry · {new Date().toLocaleDateString()}
        </footer>
      </article>
    </div>
  );
}

function SectionHeading({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h2 className={`text-lg font-semibold tracking-tight ${className ?? ""}`}>
      {children}
    </h2>
  );
}

function TokenTable({ title, group }: { title: string; group?: TokenGroup }) {
  if (!group || Object.keys(group).length === 0) return null;
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="border-b border-border bg-secondary/40 px-3 py-2 text-xs font-semibold">
        {title}
      </div>
      <table className="w-full text-left text-xs">
        <tbody className="divide-y divide-border">
          {Object.entries(group).map(([name, token]) => (
            <tr key={name}>
              <td className="px-3 py-1.5 font-mono">{name}</td>
              <td className="px-3 py-1.5 font-mono text-muted-foreground">
                {String(token.$value)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HandoffComponent({ doc }: { doc: ComponentDoc }) {
  return (
    <div className="rounded-xl border border-border bg-surface/40 p-5">
      <h3 className="text-base font-semibold">{doc.name}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{doc.description}</p>

      <p className="mt-4 text-sm">
        <span className="font-medium">Usage. </span>
        <span className="text-foreground/90">{doc.usage}</span>
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-1.5 text-xs font-semibold text-[color:var(--success)]">Do</p>
          <ul className="flex flex-col gap-1 text-xs text-foreground/80">
            {doc.dos.map((d, i) => <li key={i}>· {d}</li>)}
          </ul>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-semibold text-error">Don&apos;t</p>
          <ul className="flex flex-col gap-1 text-xs text-foreground/80">
            {doc.donts.map((d, i) => <li key={i}>· {d}</li>)}
          </ul>
        </div>
      </div>

      {doc.variants.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {doc.variants.map((v) => (
            <span
              key={v.name}
              className="rounded-md border border-border bg-secondary/40 px-2.5 py-1 text-xs"
              title={v.description}
            >
              {v.name}
            </span>
          ))}
        </div>
      )}

      {doc.props.length > 0 && (
        <div className="mt-4 overflow-hidden rounded-lg border border-border">
          <table className="w-full text-left text-xs">
            <thead className="bg-secondary/50 text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Prop</th>
                <th className="px-3 py-2 font-medium">Type</th>
                <th className="px-3 py-2 font-medium">Default</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {doc.props.map((p) => (
                <tr key={p.name}>
                  <td className="px-3 py-1.5 font-mono">
                    {p.name}
                    {p.required && <span className="ml-1 text-error">*</span>}
                  </td>
                  <td className="px-3 py-1.5 font-mono text-muted-foreground">{p.type}</td>
                  <td className="px-3 py-1.5 font-mono text-muted-foreground">{p.default ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-4 text-xs text-muted-foreground">
        <span className="font-medium text-foreground/80">Accessibility. </span>
        {doc.accessibility}
      </p>

      <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-background/60 p-3 font-mono text-xs leading-relaxed text-foreground/90">
        <code>{doc.codeExample}</code>
      </pre>
    </div>
  );
}
