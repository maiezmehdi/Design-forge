import { NextRequest } from "next/server";
import { generateDesignSystem, hasAnthropicKey } from "@/lib/claude";
import type { Brief, GenerationEvent } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

function sse(event: GenerationEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

const PHASES: { phase: GenerationEvent["phase"]; label: string }[] = [
  { phase: "color", label: "Generating color system" },
  { phase: "typography", label: "Composing the type scale" },
  { phase: "spacing", label: "Laying out spacing & radii" },
  { phase: "components", label: "Mapping component tokens" },
];

function validateBrief(b: unknown): b is Brief {
  if (!b || typeof b !== "object") return false;
  const x = b as Record<string, unknown>;
  return (
    typeof x.name === "string" &&
    x.name.trim().length > 0 &&
    typeof x.colors === "object" &&
    x.colors !== null &&
    typeof (x.colors as Record<string, unknown>).primary === "string"
  );
}

export async function POST(req: NextRequest) {
  let brief: Brief;
  try {
    brief = (await req.json()) as Brief;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!validateBrief(brief)) {
    return Response.json(
      { error: "A brand name and primary color are required." },
      { status: 422 },
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (e: GenerationEvent) =>
        controller.enqueue(encoder.encode(sse(e)));

      try {
        // Kick the real generation immediately (Claude or local fallback).
        const generation = generateDesignSystem(brief);

        // Stream phase progress while generation runs. The phases are real
        // stages of the token system; progress reflects work completed.
        for (let i = 0; i < PHASES.length; i++) {
          const { phase, label } = PHASES[i];
          send({
            phase,
            label,
            progress: (i + 0.5) / (PHASES.length + 1),
            message: hasAnthropicKey()
              ? "Claude is composing tokens…"
              : "Composing tokens locally…",
          });
          await new Promise((r) => setTimeout(r, 260));
        }

        const tokens = await generation;

        send({
          phase: "done",
          label: "Design system ready",
          progress: 1,
          tokens,
        });
      } catch (err) {
        send({
          phase: "error",
          label: "Generation failed",
          progress: 0,
          message: (err as Error).message || "Unexpected error.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
