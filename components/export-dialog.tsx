"use client";

import { useState } from "react";
import { Copy, Check, Download } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  tokensToCSSVariables,
  tokensToDTCG,
  tokensToTailwind,
} from "@/lib/tokens";
import { useToast } from "@/components/ui/toast";
import type { DesignSystem } from "@/lib/types";
import { slugify } from "@/lib/utils";

export function ExportDialog({
  system,
  trigger,
}: {
  system: DesignSystem;
  trigger: React.ReactNode;
}) {
  const { toast } = useToast();
  const [copied, setCopied] = useState<string | null>(null);

  const formats = {
    css: { label: "CSS", ext: "css", code: tokensToCSSVariables(system.tokens) },
    dtcg: { label: "DTCG JSON", ext: "json", code: tokensToDTCG(system.tokens) },
    tailwind: { label: "Tailwind", ext: "ts", code: tokensToTailwind(system.tokens) },
  };

  const copy = async (key: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(key);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      toast({ variant: "error", title: "Couldn't copy to clipboard" });
    }
  };

  const download = (ext: string, code: string) => {
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slugify(system.name)}-tokens.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ variant: "success", title: "Downloaded", description: a.download });
  };

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Export tokens</DialogTitle>
          <DialogDescription>
            Copy or download {system.name}&apos;s tokens in your preferred format.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="css">
          <TabsList>
            {Object.entries(formats).map(([key, f]) => (
              <TabsTrigger key={key} value={key}>
                {f.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {Object.entries(formats).map(([key, f]) => (
            <TabsContent key={key} value={key}>
              <div className="relative">
                <div className="absolute right-2 top-2 flex gap-1.5">
                  <Button size="sm" variant="secondary" onClick={() => copy(key, f.code)}>
                    {copied === key ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    {copied === key ? "Copied" : "Copy"}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => download(f.ext, f.code)}>
                    <Download className="size-3.5" />
                  </Button>
                </div>
                <pre className="max-h-80 overflow-auto rounded-lg border border-border bg-background/60 p-4 font-mono text-xs leading-relaxed">
                  <code>{f.code}</code>
                </pre>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
