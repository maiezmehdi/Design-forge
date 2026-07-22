"use client";

import { useRef, useState } from "react";
import {
  FileText,
  Image as ImageIcon,
  Loader2,
  ArrowRight,
  Check,
  RotateCcw,
  Paperclip,
  X,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import {
  parseBriefFromText,
  extractPaletteFromImage,
  briefFromPalette,
  prettifyFileName,
  type ExtractedBrief,
} from "@/lib/brief-extract";
import type { Brief } from "@/lib/types";

const FILE_ACCEPT = ".md,.markdown,.json,.yaml,.yml,.txt";

const EXAMPLES = [
  "A bold fintech app for Gen-Z — electric indigo, high contrast, rounded.",
  "Calm healthcare dashboard, soft teal and slate, friendly and accessible.",
  "Minimalist developer tool, near-monochrome with a single lime accent.",
];

interface ApiBrief extends Brief {
  palette?: string[];
}

interface Attachment {
  kind: "file" | "image";
  file: File;
}

async function fileToBase64(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let i = 0; i < buf.length; i++) binary += String.fromCharCode(buf[i]);
  return btoa(binary);
}

/** Ask the AI recognition route to extract a brief; null means fall back to local. */
async function aiExtract(
  payload: Record<string, unknown>,
  source: "file" | "image" | "prompt",
  sourceName: string,
): Promise<ExtractedBrief | null> {
  try {
    const res = await fetch("/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { brief: ApiBrief | null };
    if (!data.brief) return null;
    const b = data.brief;
    return {
      name: b.name,
      industry: b.industry,
      tone: b.tone,
      colors: b.colors,
      fontPreference: b.fontPreference,
      darkMode: b.darkMode,
      palette: b.palette ?? [],
      source,
      sourceName,
    };
  } catch {
    return null;
  }
}

export function CreateStart({
  onDescribe,
  onExtracted,
}: {
  onDescribe: () => void;
  onExtracted: (brief: ExtractedBrief) => void;
}) {
  const { toast } = useToast();
  const [prompt, setPrompt] = useState("");
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [preview, setPreview] = useState<ExtractedBrief | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);

  const attach = (file: File) => {
    const isImage = file.type.startsWith("image/");
    setAttachment({ kind: isImage ? "image" : "file", file });
  };

  const canSubmit = !busy && (attachment !== null || prompt.trim().length >= 4);

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    const context = prompt.trim() || undefined;
    try {
      let brief: ExtractedBrief | null = null;

      if (attachment?.kind === "image") {
        const file = attachment.file;
        const base64 = await fileToBase64(file);
        brief = await aiExtract(
          {
            kind: "image",
            imageBase64: base64,
            mimeType: file.type || "image/png",
            filename: file.name,
            context,
          },
          "image",
          file.name,
        );
        if (!brief) {
          const palette = await extractPaletteFromImage(file);
          if (palette.length === 0) throw new Error("no colors");
          brief = briefFromPalette(palette, prettifyFileName(file.name), file.name);
        }
      } else if (attachment?.kind === "file") {
        const file = attachment.file;
        const text = await file.text();
        brief =
          (await aiExtract(
            { kind: "file", text, filename: file.name, context },
            "file",
            file.name,
          )) ?? parseBriefFromText(text, file.name);
      } else {
        const text = prompt.trim();
        brief =
          (await aiExtract({ kind: "prompt", text }, "prompt", "your description")) ??
          { ...parseBriefFromText(text), source: "prompt", sourceName: undefined };
      }

      setPreview(brief);
    } catch {
      toast({ variant: "error", title: "Couldn't read that — try another input" });
    } finally {
      setBusy(false);
    }
  };

  if (preview) {
    return (
      <RecognitionReview
        brief={preview}
        onUse={() => onExtracted(preview)}
        onReset={() => setPreview(null)}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const file = e.dataTransfer.files?.[0];
          if (file) attach(file);
        }}
        className={cn(
          "rounded-2xl border bg-surface/50 p-3 transition-colors",
          drag ? "border-primary ring-1 ring-primary/40" : "border-border",
        )}
      >
        <input
          ref={fileRef}
          type="file"
          accept={FILE_ACCEPT}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) attach(f);
            e.target.value = "";
          }}
        />
        <input
          ref={imageRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) attach(f);
            e.target.value = "";
          }}
        />

        {attachment && (
          <div className="mb-2 flex items-center gap-2 rounded-lg border border-border bg-background/50 px-3 py-2">
            {attachment.kind === "image" ? (
              <ImageIcon className="size-4 text-primary" />
            ) : (
              <FileText className="size-4 text-primary" />
            )}
            <span className="min-w-0 flex-1 truncate text-sm">{attachment.file.name}</span>
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
              {attachment.kind}
            </span>
            <button
              type="button"
              onClick={() => setAttachment(null)}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label="Remove attachment"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        <Textarea
          autoFocus
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            attachment
              ? "Add any extra direction (optional) — tone, name, must-have colors…"
              : "Describe the design system you want — brand, industry, tone, colors, dark mode. Or attach a brand file / image."
          }
          className="min-h-28 border-0 bg-transparent px-2 focus-visible:ring-0"
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submit();
          }}
        />

        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
            >
              <Paperclip className="size-4" />
              File
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => imageRef.current?.click()}
            >
              <ImageIcon className="size-4" />
              Image
            </Button>
          </div>
          <Button onClick={submit} disabled={!canSubmit}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
            {busy ? "Reading…" : "Draft my system"}
          </Button>
        </div>
      </div>

      {!attachment && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setPrompt(ex)}
              className="rounded-full border border-border bg-background/40 px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
            >
              {ex.length > 44 ? ex.slice(0, 42) + "…" : ex}
            </button>
          ))}
        </div>
      )}

      <p className="mt-4 text-center text-xs text-muted-foreground">
        Markdown / JSON / YAML files &amp; images supported · you can review
        everything before generating ·{" "}
        <button
          type="button"
          onClick={onDescribe}
          className="font-medium text-primary hover:underline"
        >
          use the guided form
        </button>
      </p>
    </div>
  );
}

function RecognitionReview({
  brief,
  onUse,
  onReset,
}: {
  brief: ExtractedBrief;
  onUse: () => void;
  onReset: () => void;
}) {
  const brandColors = [
    brief.colors?.primary,
    brief.colors?.secondary,
    brief.colors?.accent,
  ].filter(Boolean) as string[];
  const palette = Array.from(new Set([...brandColors, ...brief.palette])).slice(
    0,
    8,
  );

  return (
    <div className="mx-auto w-full max-w-lg df-fade-up">
      <div className="rounded-2xl border border-border bg-surface/50 p-6">
        <div className="mb-4 flex items-center gap-2">
          <Badge variant="success">
            <Check className="size-3" /> Recognized
          </Badge>
          <span className="text-xs text-muted-foreground">
            from{" "}
            {brief.source === "image"
              ? "image"
              : brief.source === "prompt"
                ? "your description"
                : "file"}
            {brief.sourceName && brief.source !== "prompt"
              ? ` · ${brief.sourceName}`
              : ""}
          </span>
        </div>

        <h2 className="text-xl font-semibold tracking-tight">{brief.name}</h2>
        <p className="mt-1 text-sm capitalize text-muted-foreground">
          {brief.tone} tone · {brief.industry}
          {brief.fontPreference ? ` · ${brief.fontPreference}` : ""}
        </p>

        {palette.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Palette
            </p>
            <div className="flex flex-wrap gap-2">
              {palette.map((c, i) => (
                <div key={`${c}-${i}`} className="flex flex-col items-center gap-1">
                  <span
                    className="size-10 rounded-lg ring-1 ring-inset ring-black/5"
                    style={{ background: c }}
                  />
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {c}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center gap-2">
          <Button onClick={onUse} className="flex-1">
            Continue with this
            <ArrowRight className="size-4" />
          </Button>
          <Button variant="secondary" onClick={onReset}>
            <RotateCcw className="size-4" />
            Start over
          </Button>
        </div>
      </div>
    </div>
  );
}
