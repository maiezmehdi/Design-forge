"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { SystemHeader, SystemNotFound } from "@/components/system-header";
import { ComponentDocCard } from "@/components/component-doc-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDesignSystem } from "@/hooks/use-design-system";
import { useToast } from "@/components/ui/toast";
import { CORE_COMPONENTS } from "@/lib/component-docs";
import type { ComponentDoc } from "@/lib/types";

export default function ComponentsPage() {
  const { id } = useParams<{ id: string }>();
  const { system, ready } = useDesignSystem(id);
  const { toast } = useToast();
  const [docs, setDocs] = useState<Record<string, ComponentDoc>>({});
  const [bulk, setBulk] = useState(false);

  if (!ready) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
        <Skeleton className="h-96" />
      </div>
    );
  }
  if (!system) return <SystemNotFound />;

  const documentAll = async () => {
    setBulk(true);
    try {
      const results = await Promise.all(
        CORE_COMPONENTS.map(async (name) => {
          const res = await fetch("/api/document", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ componentName: name, tokens: system.tokens }),
          });
          const data = await res.json();
          return [name, data.doc as ComponentDoc] as const;
        }),
      );
      setDocs(Object.fromEntries(results));
      toast({ variant: "success", title: "All components documented" });
    } catch {
      toast({ variant: "error", title: "Documentation failed" });
    } finally {
      setBulk(false);
    }
  };

  return (
    <div>
      <SystemHeader system={system} />
      <div className="mx-auto w-full max-w-4xl px-5 py-8 sm:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Component docs</h2>
            <p className="text-sm text-muted-foreground">
              Generate precise, accessible documentation for each component.
            </p>
          </div>
          <Button onClick={documentAll} disabled={bulk}>
            {bulk ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {bulk ? "Documenting…" : "Document all"}
          </Button>
        </div>
        <div className="flex flex-col gap-4">
          {CORE_COMPONENTS.map((name) => (
            <ComponentDocCard
              key={name + (docs[name] ? "-done" : "")}
              name={name}
              tokens={system.tokens}
              initialDoc={docs[name]}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
