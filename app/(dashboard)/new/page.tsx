"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Check, RotateCcw, Save, Sparkles } from "lucide-react";
import { BriefForm } from "@/components/brief-form";
import { CreateStart } from "@/components/create-start";
import { GenerationStream } from "@/components/generation-stream";
import { TokenPreview } from "@/components/token-preview";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { useDesignSystems } from "@/hooks/use-design-system";
import { uid } from "@/lib/utils";
import type { Brief, DesignSystem, DesignTokens } from "@/lib/types";
import type { ExtractedBrief } from "@/lib/brief-extract";

type Stage = "choose" | "brief" | "generating" | "preview";

export default function NewSystemPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { create } = useDesignSystems();

  const [stage, setStage] = useState<Stage>("choose");
  const [brief, setBrief] = useState<Brief | null>(null);
  const [prefill, setPrefill] = useState<Partial<Brief> | null>(null);
  const [tokens, setTokens] = useState<DesignTokens | null>(null);

  const startGeneration = (b: Brief) => {
    setBrief(b);
    setPrefill(null);
    setTokens(null);
    setStage("generating");
  };

  const handleExtracted = (extracted: ExtractedBrief) => {
    // Strip UI-only fields before prefilling the wizard.
    const { palette: _palette, source: _source, sourceName: _sourceName, ...briefLike } =
      extracted;
    void _palette;
    void _source;
    void _sourceName;
    setPrefill(briefLike);
    setStage("brief");
  };

  const handleComplete = (t: DesignTokens) => {
    setTokens(t);
    setStage("preview");
  };

  const save = () => {
    if (!brief || !tokens) return;
    const now = new Date().toISOString();
    const system: DesignSystem = {
      id: uid("ds"),
      name: brief.name,
      industry: brief.industry,
      brief,
      tokens,
      created_at: now,
      updated_at: now,
    };
    create(system);
    toast({ variant: "success", title: "Design system saved", description: `${brief.name} is ready.` });
    router.push(`/systems/${system.id}`);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      {stage === "choose" && (
        <>
          <header className="mb-10 text-center">
            <Badge variant="default" className="mb-4">
              <Sparkles className="size-3" /> AI design system generator
            </Badge>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Create a design system
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Start from a description, an existing brand file, or an image —
              whichever you have.
            </p>
          </header>
          <CreateStart
            onDescribe={() => {
              setPrefill(null);
              setStage("brief");
            }}
            onExtracted={handleExtracted}
          />
        </>
      )}

      {stage === "brief" && (
        <>
          <header className="mb-6 text-center">
            <Badge variant="default" className="mb-4">
              <Sparkles className="size-3" /> AI design system generator
            </Badge>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {prefill ? "Review your brand" : "Describe your brand"}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              {prefill
                ? "We prefilled this from your upload — adjust anything, then generate."
                : "Five inputs. We generate a full DTCG token system — color, type, spacing, components — in seconds."}
            </p>
          </header>
          <div className="mx-auto mb-6 flex max-w-2xl">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setPrefill(null);
                setStage("choose");
              }}
            >
              <ArrowLeft className="size-4" />
              Choose a different method
            </Button>
          </div>
          <BriefForm
            onSubmit={startGeneration}
            defaultBrief={prefill ?? brief ?? undefined}
          />
        </>
      )}

      {stage === "generating" && brief && (
        <GenerationStream
          brief={brief}
          onComplete={handleComplete}
          onCancel={() => setStage("brief")}
        />
      )}

      {stage === "preview" && brief && tokens && (
        <div className="df-fade-up">
          <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="success">
                  <Check className="size-3" /> Generated
                </Badge>
                <span className="text-sm text-muted-foreground capitalize">
                  {brief.tone} · {brief.industry}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight">
                {brief.name} design system
              </h1>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setStage("brief")}>
                <RotateCcw className="size-4" />
                Edit brief
              </Button>
              <Button onClick={save}>
                <Save className="size-4" />
                Save system
              </Button>
            </div>
          </header>

          <TokenPreview tokens={tokens} />

          <div className="mt-10 flex justify-center">
            <Button size="lg" onClick={save}>
              <Save className="size-4" />
              Save {brief.name}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
