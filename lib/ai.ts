// Provider-agnostic AI orchestration. Prefers Gemini when its key is present,
// falls back to Anthropic, and finally throws so callers can use their local
// deterministic fallback. Supports an optional image part (vision) for both
// providers.

import Anthropic from "@anthropic-ai/sdk";
import { geminiGenerate, hasGeminiKey, type GeminiPart } from "./gemini";

export const ANTHROPIC_MODEL = "claude-sonnet-4-6";

export function hasAnthropicKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function hasAiKey(): boolean {
  return hasGeminiKey() || hasAnthropicKey();
}

export type AiProvider = "gemini" | "anthropic" | "local";

export function aiProvider(): AiProvider {
  if (hasGeminiKey()) return "gemini";
  if (hasAnthropicKey()) return "anthropic";
  return "local";
}

export interface AiImage {
  mimeType: string; // e.g. image/png, image/jpeg
  base64: string;
}

export interface AiRequest {
  system: string;
  text: string;
  image?: AiImage;
  json?: boolean;
  maxOutputTokens?: number;
}

let _anthropic: Anthropic | null = null;
function anthropic(): Anthropic {
  if (!_anthropic) {
    _anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return _anthropic;
}

function geminiParts(req: AiRequest): GeminiPart[] {
  const parts: GeminiPart[] = [{ text: req.text }];
  if (req.image) {
    parts.push({
      inlineData: { mimeType: req.image.mimeType, data: req.image.base64 },
    });
  }
  return parts;
}

async function anthropicComplete(req: AiRequest): Promise<string> {
  const content: Anthropic.ContentBlockParam[] = [];
  if (req.image) {
    content.push({
      type: "image",
      source: {
        type: "base64",
        media_type: req.image
          .mimeType as "image/jpeg" | "image/png" | "image/gif" | "image/webp",
        data: req.image.base64,
      },
    });
  }
  content.push({ type: "text", text: req.text });

  const response = await anthropic().messages.create({
    model: ANTHROPIC_MODEL,
    max_tokens: req.maxOutputTokens ?? 4096,
    system: req.system,
    messages: [{ role: "user", content }],
  });
  return response.content[0]?.type === "text" ? response.content[0].text : "";
}

/**
 * Run a completion through the best available provider. Throws if no provider
 * is configured or all configured providers fail — callers should catch and
 * fall back to their local deterministic path.
 */
export async function aiComplete(req: AiRequest): Promise<string> {
  let lastError: unknown;

  if (hasGeminiKey()) {
    try {
      return await geminiGenerate(req.system, geminiParts(req), {
        json: req.json,
        maxOutputTokens: req.maxOutputTokens,
      });
    } catch (err) {
      lastError = err;
    }
  }

  if (hasAnthropicKey()) {
    try {
      return await anthropicComplete(req);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError ?? new Error("No AI provider configured");
}
