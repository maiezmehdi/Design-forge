"use client";

import { useRef, useState } from "react";
import {
  Sparkles,
  FileText,
  Image as ImageIcon,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Check,
  RotateCcw,
  Upload,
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

interface ApiBrief extends Brief {
  palette?: string[];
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
  const [busy, setBusy] = useState<null | "file" | "image" | "prompt">(null);
  const [mode, setMode] = useState<"choose" | "prompt">("choose");
  const [prompt, setPrompt] = useState("");
  const [preview, setPreview] = useState<ExtractedBrief | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);

  const handlePrompt = async () => {
    const text = prompt.trim();
    if (!text) return;
    setBusy("prompt");
    try {
      const ai = await aiExtract(
        { kind: "prompt", text },
        "prompt",
        "your description",
      );
      const brief: ExtractedBrief =
        ai ?? { ...parseBriefFromText(text), source: "prompt", sourceName: undefined };
      setPreview(brief);
      toast({
        variant: "success",
        title: "Description understood",
        description: ai ? "AI drafted a brief from your prompt." : "Drafted a brief from your prompt.",
      });
    } catch {
      toast({ variant: "error", title: "Couldn't read that description" });
    } finally {
      setBusy(null);
    }
  };

  const handleFile = async (file: File) => {
    setBusy("file");
    try {
      const text = await file.text();
      // Try AI recognition first; fall back to local heuristics.
      const ai = await aiExtract(
        { kind: "file", text, filename: file.name },
        "file",
        file.name,
      );
      const brief = ai ?? parseBriefFromText(text, file.name);
      setPreview(brief);
      toast({
        variant: "success",
        title: "File recognized",
        description: `${ai ? "AI extracted" : "Extracted"} a brief from ${file.name}.`,
      });
    } catch {
      toast({ variant: "error", title: "Couldn't read that file" });
    } finally {
      setBusy(null);
    }
  };

  const handleImage = async (file: File) => {
    setBusy("image");
    try {
      // Try AI vision first; fall back to local palette extraction.
      const base64 = await fileToBase64(file);
      const ai = await aiExtract(
        {
          kind: "image",
          imageBase64: base64,
          mimeType: file.type || "image/png",
          filename: file.name,
        },
        "image",
        file.name,
      );
      let brief = ai;
      if (!brief) {
        const palette = await extractPaletteFromImage(file);
        if (palette.length === 0) throw new Error("no colors");
        brief = briefFromPalette(palette, prettifyFileName(file.name), file.name);
      }
      setPreview(brief);
      toast({
        variant: "success",
        title: "Image recognized",
        description: ai
          ? `AI read the palette from ${file.name}.`
          : `Pulled colors from ${file.name}.`,
      });
    } catch {
      toast({ variant: "error", title: "Couldn't read colors from that image" });
    } finally {
      setBusy(null);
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

  if (mode === "prompt") {
    return (
      <PromptPanel
        value={prompt}
        onChange={setPrompt}
        busy={busy === "prompt"}
        onSubmit={handlePrompt}
        onBack={() => setMode("choose")}
        onGuided={onDescribe}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="grid gap-4 sm:grid-cols-3">
        <MethodCard
          icon={Sparkles}
          title="Describe it"
          desc="Write a prompt describing the system you want — AI drafts it."
          action="Start describing"
          onClick={() => setMode("prompt")}
        />

        <UploadCard
          icon={FileText}
          title="Upload a file"
          desc="Markdown, JSON or YAML brand spec. We read the tokens."
          hint=".md · .json · .yaml"
          busy={busy === "file"}
          inputRef={fileRef}
          accept={FILE_ACCEPT}
          onFile={handleFile}
        />

        <UploadCard
          icon={ImageIcon}
          title="Upload an image"
          desc="A logo, screenshot or moodboard — we extract the palette."
          hint="PNG · JPG · WEBP"
          busy={busy === "image"}
          inputRef={imageRef}
          accept="image/*"
          onFile={handleImage}
        />
      </div>
      <p className="mt-5 text-center text-xs text-muted-foreground">
        Whatever you pick, you can review and fine-tune everything before
        generating.
      </p>
    </div>
  );
}

const PROMPT_EXAMPLES = [
  "A bold fintech app for Gen-Z — electric indigo, high contrast, rounded.",
  "Calm healthcare dashboard, soft teal and slate, friendly and accessible.",
  "Minimalist developer tool, near-monochrome with a single lime accent, mono headings.",
];

function PromptPanel({
  value,
  onChange,
  busy,
  onSubmit,
  onBack,
  onGuided,
}: {
  value: string;
  onChange: (v: string) => void;
  busy: boolean;
  onSubmit: () => void;
  onBack: () => void;
  onGuided: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-xl df-fade-up">
      <div className="rounded-2xl border border-border bg-surface/50 p-5">
        <div className="mb-3 flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-accent-muted text-primary">
            <Wand2 className="size-4" />
          </span>
          <p className="text-sm font-medium">Describe your design system</p>
        </div>
        <Textarea
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g. A premium travel booking app — warm sand and deep ocean blue, elegant serif headings, generous spacing, supports dark mode."
          className="min-h-32"
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !busy) onSubmit();
          }}
        />

        <div className="mt-3 flex flex-wrap gap-2">
          {PROMPT_EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => onChange(ex)}
              className="rounded-full border border-border bg-background/40 px-3 py-1 text-left text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
            >
              {ex.length > 48 ? ex.slice(0, 46) + "…" : ex}
            </button>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="size-4" />
            Back
          </Button>
          <Button onClick={onSubmit} disabled={busy || value.trim().length < 4}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
            {busy ? "Reading…" : "Draft my system"}
          </Button>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Prefer structured inputs?{" "}
        <button
          type="button"
          onClick={onGuided}
          className="font-medium text-primary hover:underline"
        >
          Use the guided form
        </button>
        .
      </p>
    </div>
  );
}

function MethodCard({
  icon: Icon,
  title,
  desc,
  action,
  onClick,
}: {
  icon: typeof Sparkles;
  title: string;
  desc: string;
  action: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-start gap-3 rounded-xl border border-border bg-surface/40 p-5 text-left transition-all hover:border-border-strong hover:bg-surface hover:shadow-[0_10px_20px_-12px_rgba(26,28,28,0.15)]"
    >
      <span className="grid size-10 place-items-center rounded-lg bg-accent-muted text-primary">
        <Icon className="size-5" />
      </span>
      <div className="flex-1">
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
      </div>
      <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary">
        {action}
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </button>
  );
}

function UploadCard({
  icon: Icon,
  title,
  desc,
  hint,
  busy,
  inputRef,
  accept,
  onFile,
}: {
  icon: typeof Sparkles;
  title: string;
  desc: string;
  hint: string;
  busy: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  accept: string;
  onFile: (file: File) => void;
}) {
  const [drag, setDrag] = useState(false);

  return (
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
        if (file) onFile(file);
      }}
      className={cn(
        "group flex flex-col items-start gap-3 rounded-xl border p-5 text-left transition-all",
        drag
          ? "border-primary bg-accent-muted ring-1 ring-primary/40"
          : "border-border bg-surface/40 hover:border-border-strong hover:bg-surface",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />
      <span className="grid size-10 place-items-center rounded-lg bg-accent-muted text-primary">
        {busy ? <Loader2 className="size-5 animate-spin" /> : <Icon className="size-5" />}
      </span>
      <div className="flex-1">
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
      </div>
      <Button
        size="sm"
        variant="secondary"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        <Upload className="size-3.5" />
        {busy ? "Reading…" : "Choose or drop"}
      </Button>
      <span className="text-[11px] uppercase tracking-wider text-muted-foreground/70">
        {hint}
      </span>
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
  // Lead with the recognized brand colors, then fill with other palette hues.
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
