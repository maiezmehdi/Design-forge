"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Sparkles, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Brief, FontPreference, Tone } from "@/lib/types";

const TONES: { value: Tone; label: string; blurb: string; swatch: string[] }[] = [
  { value: "minimal", label: "Minimal", blurb: "Neutral, restrained, lots of space", swatch: ["#e4e4e7", "#a1a1aa", "#52525b"] },
  { value: "bold", label: "Bold", blurb: "High contrast, vivid, confident", swatch: ["#6C63FF", "#EC4899", "#09090b"] },
  { value: "playful", label: "Playful", blurb: "Warm, rounded, saturated", swatch: ["#F97316", "#22D1A0", "#6C63FF"] },
  { value: "corporate", label: "Corporate", blurb: "Trusted, precise, professional", swatch: ["#2563EB", "#1e3a8a", "#64748b"] },
  { value: "friendly", label: "Friendly", blurb: "Approachable, soft, human", swatch: ["#16A34A", "#F59E0B", "#10b981"] },
];

const INDUSTRIES = [
  "fintech", "healthcare", "saas", "e-commerce", "education",
  "media", "travel", "real estate", "gaming", "non-profit",
];

const FONTS: { value: FontPreference; label: string }[] = [
  { value: "auto", label: "Auto (recommended)" },
  { value: "sans", label: "Sans-serif" },
  { value: "serif", label: "Serif" },
  { value: "mono", label: "Monospace" },
];

const STEPS = ["Brand basics", "Colors", "Tone"];

function isHex(v: string) {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v);
}

export function BriefForm({
  onSubmit,
  defaultBrief,
}: {
  onSubmit: (brief: Brief) => void;
  defaultBrief?: Partial<Brief>;
}) {
  const [step, setStep] = useState(0);
  const [brief, setBrief] = useState<Brief>({
    name: defaultBrief?.name ?? "",
    industry: defaultBrief?.industry ?? "saas",
    tone: defaultBrief?.tone ?? "minimal",
    colors: {
      primary: defaultBrief?.colors?.primary ?? "#6C63FF",
      secondary: defaultBrief?.colors?.secondary ?? "",
      accent: defaultBrief?.colors?.accent ?? "",
    },
    fontPreference: defaultBrief?.fontPreference ?? "auto",
    darkMode: defaultBrief?.darkMode ?? true,
  });

  const set = (patch: Partial<Brief>) => setBrief((b) => ({ ...b, ...patch }));
  const setColor = (key: "primary" | "secondary" | "accent", v: string) =>
    setBrief((b) => ({ ...b, colors: { ...b.colors, [key]: v } }));

  const canNext =
    step === 0
      ? brief.name.trim().length > 1
      : step === 1
        ? isHex(brief.colors.primary)
        : true;

  const next = () => (step < 2 ? setStep((s) => s + 1) : onSubmit(cleanBrief(brief)));
  const back = () => setStep((s) => Math.max(0, s - 1));

  return (
    <div className="mx-auto w-full max-w-2xl">
      {/* Stepper */}
      <div className="mb-8 flex items-center gap-2">
        {STEPS.map((label, i) => (
          <div key={label} className="flex flex-1 items-center gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  "grid size-7 place-items-center rounded-full border text-xs font-semibold transition-colors",
                  i < step && "border-primary bg-primary text-primary-foreground",
                  i === step && "border-primary text-primary",
                  i > step && "border-border text-muted-foreground",
                )}
              >
                {i < step ? <Check className="size-3.5" /> : i + 1}
              </div>
              <span
                className={cn(
                  "hidden text-sm font-medium sm:block",
                  i <= step ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={cn(
                  "h-px flex-1 transition-colors",
                  i < step ? "bg-primary" : "bg-border",
                )}
              />
            )}
          </div>
        ))}
      </div>

      <div key={step} className="df-fade-up">
        {step === 0 && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Brand or product name</Label>
              <Input
                id="name"
                autoFocus
                placeholder="e.g. Northwind"
                value={brief.name}
                onChange={(e) => set({ name: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && canNext && next()}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="industry">Industry</Label>
              <Select
                value={brief.industry}
                onValueChange={(v) => set({ industry: v })}
              >
                <SelectTrigger id="industry">
                  <SelectValue placeholder="Pick an industry" />
                </SelectTrigger>
                <SelectContent>
                  {INDUSTRIES.map((i) => (
                    <SelectItem key={i} value={i} className="capitalize">
                      {i}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="font">Typography preference</Label>
              <Select
                value={brief.fontPreference}
                onValueChange={(v) => set({ fontPreference: v as FontPreference })}
              >
                <SelectTrigger id="font">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FONTS.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-5">
            <ColorField
              label="Primary color"
              required
              hint="The anchor of your brand. We build a full 50–950 scale from it."
              value={brief.colors.primary}
              onChange={(v) => setColor("primary", v)}
            />
            <ColorField
              label="Secondary color"
              hint="Optional. Used for secondary brand surfaces."
              value={brief.colors.secondary ?? ""}
              onChange={(v) => setColor("secondary", v)}
            />
            <ColorField
              label="Accent color"
              hint="Optional. Highlights and emphasis. Auto-derived if blank."
              value={brief.colors.accent ?? ""}
              onChange={(v) => setColor("accent", v)}
            />
            <label className="mt-1 flex cursor-pointer items-center justify-between rounded-lg border border-border bg-secondary/30 px-4 py-3">
              <div>
                <p className="text-sm font-medium">Generate dark mode</p>
                <p className="text-xs text-muted-foreground">
                  Produce light + dark semantic token modes.
                </p>
              </div>
              <Toggle
                checked={brief.darkMode}
                onChange={(v) => set({ darkMode: v })}
              />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {TONES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => set({ tone: t.value })}
                className={cn(
                  "group flex flex-col gap-3 rounded-xl border p-4 text-left transition-all",
                  brief.tone === t.value
                    ? "border-primary bg-accent-muted ring-1 ring-primary/40"
                    : "border-border bg-surface/40 hover:border-border-strong hover:bg-secondary/40",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{t.label}</span>
                  {brief.tone === t.value && (
                    <Check className="size-4 text-primary" />
                  )}
                </div>
                <div className="flex gap-1.5">
                  {t.swatch.map((c) => (
                    <span
                      key={c}
                      className="h-6 flex-1 rounded-md ring-1 ring-inset ring-white/10"
                      style={{ background: c }}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{t.blurb}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={back}
          className={cn(step === 0 && "invisible")}
        >
          <ArrowLeft className="size-4" />
          Back
        </Button>
        <Button onClick={next} disabled={!canNext} size="lg">
          {step === 2 ? (
            <>
              <Sparkles className="size-4" />
              Generate design system
            </>
          ) : (
            <>
              Continue
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

function cleanBrief(b: Brief): Brief {
  return {
    ...b,
    name: b.name.trim(),
    colors: {
      primary: b.colors.primary,
      secondary: b.colors.secondary?.trim() ? b.colors.secondary : undefined,
      accent: b.colors.accent?.trim() ? b.colors.accent : undefined,
    },
  };
}

function ColorField({
  label,
  value,
  onChange,
  hint,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  required?: boolean;
}) {
  const valid = value === "" ? !required : isHex(value);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <Label>
          {label}
          {!required && <span className="ml-1.5 text-xs text-muted-foreground">optional</span>}
        </Label>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative size-10 shrink-0 overflow-hidden rounded-lg ring-1 ring-inset ring-white/10">
          <input
            type="color"
            value={isHex(value) ? value : "#6C63FF"}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="absolute -inset-2 h-[calc(100%+1rem)] w-[calc(100%+1rem)] cursor-pointer border-0 bg-transparent p-0"
            aria-label={`${label} swatch`}
          />
        </div>
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#000000"
          className={cn("font-mono uppercase", !valid && "border-error focus-visible:border-error")}
        />
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition-colors",
        checked ? "bg-primary" : "bg-border-strong",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 size-5 rounded-full bg-white transition-transform",
          checked && "translate-x-5",
        )}
      />
    </button>
  );
}
