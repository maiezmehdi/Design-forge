import { NextRequest } from "next/server";
import { aiComplete, hasAiKey, aiProvider } from "@/lib/ai";
import { extractJson } from "@/lib/claude";
import type { Brief, FontPreference, Tone } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const EXTRACT_SYSTEM = `You are a brand analyst for a design system tool. Given a brand document or an image (logo, screenshot, or moodboard), extract a concise brand brief.

Output ONLY valid JSON with exactly these fields, no prose, no markdown:
{
  "name": string,                       // brand or product name; infer if not explicit
  "industry": string,                   // lowercase, e.g. "fintech", "saas", "healthcare"
  "tone": "minimal"|"bold"|"playful"|"corporate"|"friendly",
  "colors": { "primary": "#RRGGBB", "secondary": "#RRGGBB"|null, "accent": "#RRGGBB"|null },
  "fontPreference": "sans"|"serif"|"mono"|"auto",
  "darkMode": boolean,                  // true if the brand supports/uses dark UI
  "palette": string[]                   // up to 6 notable hex colors, primary first
}

Rules:
- All colors must be 6-digit hex like "#3525CD". Uppercase.
- For an image, derive colors from what you actually see; pick the most brand-defining hue as primary.
- Choose the single closest tone. Never invent fields.`;

const TONES: Tone[] = ["minimal", "bold", "playful", "corporate", "friendly"];
const FONTS: FontPreference[] = ["sans", "serif", "mono", "auto"];
const HEX = /^#[0-9A-Fa-f]{6}$/;

function coerceHex(v: unknown): string | undefined {
  if (typeof v === "string" && HEX.test(v)) return v.toUpperCase();
  return undefined;
}

interface ExtractResult {
  name: string;
  industry: string;
  tone: Tone;
  colors: Brief["colors"];
  fontPreference: FontPreference;
  darkMode: boolean;
  palette: string[];
}

function coerce(raw: unknown): ExtractResult {
  const o = (raw ?? {}) as Record<string, unknown>;
  const colorsIn = (o.colors ?? {}) as Record<string, unknown>;
  const primary = coerceHex(colorsIn.primary) ?? "#3525CD";
  const secondary = coerceHex(colorsIn.secondary);
  const accent = coerceHex(colorsIn.accent);
  const paletteIn = Array.isArray(o.palette) ? o.palette : [];
  const palette = Array.from(
    new Set(
      [primary, secondary, accent, ...paletteIn.map(coerceHex)].filter(
        Boolean,
      ) as string[],
    ),
  ).slice(0, 6);

  return {
    name: typeof o.name === "string" && o.name.trim() ? o.name.trim() : "Imported system",
    industry:
      typeof o.industry === "string" && o.industry.trim()
        ? o.industry.trim().toLowerCase()
        : "saas",
    tone: TONES.includes(o.tone as Tone) ? (o.tone as Tone) : "minimal",
    colors: { primary, secondary, accent },
    fontPreference: FONTS.includes(o.fontPreference as FontPreference)
      ? (o.fontPreference as FontPreference)
      : "auto",
    darkMode: typeof o.darkMode === "boolean" ? o.darkMode : true,
    palette,
  };
}

export async function POST(req: NextRequest) {
  // No AI provider configured — signal the client to use local extraction.
  if (!hasAiKey()) {
    return Response.json({ brief: null, provider: "local" });
  }

  let body: {
    kind?: "file" | "image" | "prompt";
    text?: string;
    imageBase64?: string;
    mimeType?: string;
    filename?: string;
    context?: string; // optional extra prompt describing what the user wants
  };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { kind, text, imageBase64, mimeType, filename, context } = body;
  const contextLine = context?.trim()
    ? `\n\nThe user also described what they want: "${context.trim()}". Let this steer tone, name, and colors where the source is ambiguous.`
    : "";

  try {
    let result: string;
    if (kind === "image" && imageBase64 && mimeType) {
      result = await aiComplete({
        system: EXTRACT_SYSTEM,
        text: `Analyze this image${filename ? ` (${filename})` : ""} and extract the brand brief as JSON.${contextLine}`,
        image: { mimeType, base64: imageBase64 },
        json: true,
        maxOutputTokens: 1024,
      });
    } else if (text) {
      result = await aiComplete({
        system: EXTRACT_SYSTEM,
        text: `Extract the brand brief as JSON from this ${kind === "prompt" ? "description" : "document"}${filename ? ` (${filename})` : ""}:\n\n${text.slice(0, 20000)}${contextLine}`,
        json: true,
        maxOutputTokens: 1024,
      });
    } else {
      return Response.json(
        { error: "Provide file text or an image." },
        { status: 422 },
      );
    }

    const parsed = JSON.parse(extractJson(result));
    return Response.json({ brief: coerce(parsed), provider: aiProvider() });
  } catch (err) {
    // Let the client fall back to local extraction on any failure.
    return Response.json({
      brief: null,
      provider: "local",
      error: (err as Error).message,
    });
  }
}
