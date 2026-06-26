"use client";

import { useState } from "react";
import { Check, X, Sparkles, Loader2, Code2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ComponentDoc, DesignTokens } from "@/lib/types";

export function ComponentDocCard({
  name,
  tokens,
  initialDoc,
}: {
  name: string;
  tokens: DesignTokens;
  initialDoc?: ComponentDoc;
}) {
  const [doc, setDoc] = useState<ComponentDoc | null>(initialDoc ?? null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(Boolean(initialDoc));
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ componentName: name, tokens }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed");
      const data = await res.json();
      setDoc(data.doc as ComponentDoc);
      setOpen(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            {name}
            {doc && <Badge variant="success">Documented</Badge>}
          </CardTitle>
          <CardDescription className="mt-1">
            {doc?.description ?? "Generate AI documentation for this component."}
          </CardDescription>
        </div>
        {!doc ? (
          <Button size="sm" onClick={generate} disabled={loading}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {loading ? "Writing…" : "Document"}
          </Button>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
          >
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
          </Button>
        )}
      </CardHeader>

      {error && (
        <CardContent>
          <p className="text-sm text-error">{error}</p>
        </CardContent>
      )}

      {doc && open && (
        <CardContent className="df-fade-up flex flex-col gap-6 border-t border-border pt-6">
          <div>
            <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Usage
            </h4>
            <p className="text-sm text-foreground/90">{doc.usage}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <GuideList title="Do" items={doc.dos} positive />
            <GuideList title="Don't" items={doc.donts} />
          </div>

          {doc.variants.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Variants
              </h4>
              <div className="flex flex-wrap gap-2">
                {doc.variants.map((v) => (
                  <span
                    key={v.name}
                    className="rounded-lg border border-border bg-secondary/40 px-3 py-1.5 text-xs"
                    title={v.description}
                  >
                    {v.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {doc.props.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Props
              </h4>
              <div className="overflow-hidden rounded-lg border border-border">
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
                        <td className="px-3 py-2 font-mono">
                          {p.name}
                          {p.required && <span className="ml-1 text-error">*</span>}
                        </td>
                        <td className="px-3 py-2 font-mono text-muted-foreground">{p.type}</td>
                        <td className="px-3 py-2 font-mono text-muted-foreground">
                          {p.default ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Code2 className="size-3.5" /> Example
            </h4>
            <pre className="overflow-x-auto rounded-lg border border-border bg-background/60 p-3.5 font-mono text-xs leading-relaxed text-foreground/90">
              <code>{doc.codeExample}</code>
            </pre>
          </div>

          <div>
            <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Accessibility
            </h4>
            <p className="text-sm text-foreground/80">{doc.accessibility}</p>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

function GuideList({
  title,
  items,
  positive,
}: {
  title: string;
  items: string[];
  positive?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border p-3.5",
        positive ? "border-[color:var(--success)]/25 bg-[color:var(--success)]/5" : "border-error/25 bg-error/5",
      )}
    >
      <h4
        className={cn(
          "mb-2 flex items-center gap-1.5 text-xs font-semibold",
          positive ? "text-[color:var(--success)]" : "text-error",
        )}
      >
        {positive ? <Check className="size-3.5" /> : <X className="size-3.5" />}
        {title}
      </h4>
      <ul className="flex flex-col gap-1.5">
        {items.map((item, i) => (
          <li key={i} className="text-xs text-foreground/80">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
