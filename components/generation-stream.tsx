"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Palette, Type, Ruler, Component, AlertTriangle } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { Brief, DesignTokens, GenerationEvent, GenerationPhase } from "@/lib/types";

const PHASE_META: { phase: GenerationPhase; label: string; icon: typeof Palette }[] = [
  { phase: "color", label: "Color system", icon: Palette },
  { phase: "typography", label: "Typography", icon: Type },
  { phase: "spacing", label: "Spacing & radii", icon: Ruler },
  { phase: "components", label: "Component tokens", icon: Component },
];

export function GenerationStream({
  brief,
  onComplete,
  onCancel,
}: {
  brief: Brief;
  onComplete: (tokens: DesignTokens) => void;
  onCancel: () => void;
}) {
  const [progress, setProgress] = useState(0.04);
  const [done, setDone] = useState<Set<GenerationPhase>>(new Set());
  const [active, setActive] = useState<GenerationPhase>("color");
  const [message, setMessage] = useState("Warming up the generator…");
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const controller = new AbortController();

    (async () => {
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(brief),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? `Request failed (${res.status})`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        const order: GenerationPhase[] = ["color", "typography", "spacing", "components"];

        while (true) {
          const { value, done: streamDone } = await reader.read();
          if (streamDone) break;
          buffer += decoder.decode(value, { stream: true });
          const chunks = buffer.split("\n\n");
          buffer = chunks.pop() ?? "";

          for (const chunk of chunks) {
            const line = chunk.replace(/^data:\s*/, "").trim();
            if (!line) continue;
            const event = JSON.parse(line) as GenerationEvent;
            setProgress((p) => Math.max(p, event.progress));
            if (event.message) setMessage(event.message);

            if (event.phase === "error") {
              setError(event.message ?? "Generation failed.");
              return;
            }
            if (event.phase === "done" && event.tokens) {
              setDone(new Set(order));
              setActive("done");
              setProgress(1);
              setMessage("Done — assembling your preview…");
              setTimeout(() => onComplete(event.tokens!), 450);
              return;
            }
            // progress phase
            setActive(event.phase);
            setDone((prev) => {
              const idx = order.indexOf(event.phase);
              const next = new Set(prev);
              for (let i = 0; i < idx; i++) next.add(order[i]);
              return next;
            });
          }
        }
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          setError((e as Error).message || "Something went wrong.");
        }
      }
    })();

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-[1300] grid place-items-center df-aurora p-6">
      <div className="w-full max-w-md df-fade-up">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        {error ? (
          <div className="rounded-2xl border border-error/40 bg-surface/80 p-8 text-center">
            <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-error/15">
              <AlertTriangle className="size-6 text-error" />
            </div>
            <h2 className="text-lg font-semibold">Generation failed</h2>
            <p className="mt-2 text-sm text-muted-foreground">{error}</p>
            <div className="mt-6 flex justify-center gap-2">
              <Button variant="secondary" onClick={onCancel}>
                Back to brief
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-surface/70 p-8 shadow-2xl backdrop-blur-xl">
            <div className="mb-6 text-center">
              <h2 className="text-lg font-semibold">
                Forging <span className="text-primary">{brief.name}</span>
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{message}</p>
            </div>

            <Progress value={Math.round(progress * 100)} className="mb-6" />

            <ul className="flex flex-col gap-2.5">
              {PHASE_META.map(({ phase, label, icon: Icon }) => {
                const isDone = done.has(phase);
                const isActive = active === phase && !isDone;
                return (
                  <li
                    key={phase}
                    className={cn(
                      "flex items-center gap-3 rounded-lg border px-3.5 py-2.5 transition-all",
                      isDone && "border-border bg-secondary/30",
                      isActive && "border-primary/40 bg-accent-muted",
                      !isDone && !isActive && "border-border/60 opacity-60",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-7 shrink-0 place-items-center rounded-md",
                        isDone ? "bg-[color:var(--success)]/15 text-[color:var(--success)]" : "bg-secondary text-muted-foreground",
                        isActive && "df-pulse-ring bg-primary/20 text-primary",
                      )}
                    >
                      {isDone ? (
                        <Check className="size-4" />
                      ) : isActive ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Icon className="size-4" />
                      )}
                    </span>
                    <span
                      className={cn(
                        "text-sm font-medium",
                        isDone || isActive ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {label}
                    </span>
                  </li>
                );
              })}
            </ul>

            <button
              onClick={onCancel}
              className="mt-6 w-full text-center text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
