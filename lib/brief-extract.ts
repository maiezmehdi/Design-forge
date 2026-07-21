// Recognize a design brief from an uploaded file (Markdown / JSON / YAML-ish)
// or an image (client-side palette extraction). Best-effort and resilient —
// always returns a usable Partial<Brief> that prefills the creation wizard.

import { hexToHsl } from "./color";
import type { Brief, FontPreference, Tone } from "./types";

export interface ExtractedBrief extends Partial<Brief> {
  name: string;
  palette: string[]; // recognized colors, for the review UI
  source: "file" | "image" | "prompt";
  sourceName?: string;
}

const HEX_RE = /#[0-9a-fA-F]{6}\b/g;

const TONE_KEYWORDS: Record<Tone, string[]> = {
  minimal: ["minimalist", "minimal", "restrained", "understated", "clean"],
  bold: ["bold", "vivid", "high-contrast", "high contrast", "striking", "confident"],
  playful: ["playful", "whimsical", "fun", "quirky"],
  corporate: ["corporate", "enterprise", "professional", "authoritative", "precise"],
  friendly: ["friendly", "approachable", "warm", "human", "welcoming"],
};

const INDUSTRIES = [
  "fintech", "healthcare", "saas", "e-commerce", "ecommerce", "education",
  "media", "travel", "real estate", "gaming", "non-profit",
];

function normHex(h: string): string {
  return h.toUpperCase();
}

function prettifyName(filename: string): string {
  return filename
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/** Saturation × lightness weighting used to pick a vivid "brand" color. */
function vividness(hex: string): number {
  const { s, l } = hexToHsl(hex);
  // Favor saturated mid-tones; penalize near-white / near-black.
  const midness = 1 - Math.abs(l - 55) / 55;
  return (s / 100) * Math.max(0, midness);
}

function detectTone(lower: string): Tone {
  let best: Tone = "minimal";
  let bestScore = 0;
  for (const [tone, words] of Object.entries(TONE_KEYWORDS) as [Tone, string[]][]) {
    const score = words.reduce(
      (acc, w) => acc + (lower.includes(w) ? 1 : 0),
      0,
    );
    if (score > bestScore) {
      bestScore = score;
      best = tone;
    }
  }
  return best;
}

function detectFont(lower: string): FontPreference {
  if (/\bmonospace\b|\bmono\b|geist mono|jetbrains|code font/.test(lower)) {
    // Only treat as mono if it's the primary type direction, not just a code accent.
    if (/mono(space)? (for|is|as) (the )?(primary|body|heading)/.test(lower)) {
      return "mono";
    }
  }
  if (/\bserif\b/.test(lower) && !/sans-?serif/.test(lower)) return "serif";
  if (/sans-?serif|geist|inter|helvetica|system-ui/.test(lower)) return "sans";
  return "auto";
}

/** Parse a Markdown / JSON / YAML-ish brand file into a brief. */
export function parseBriefFromText(text: string, filename?: string): ExtractedBrief {
  const lower = text.toLowerCase();
  const kv: Record<string, string> = {};
  let name = "";

  // Frontmatter block (--- ... ---), common in Markdown brand specs.
  const fm = text.match(/^---\s*\n([\s\S]*?)\n---/);
  if (fm) {
    const body = fm[1];
    const nameM = body.match(/^\s*name:\s*(.+)$/m);
    if (nameM) name = nameM[1].trim().replace(/^['"]|['"]$/g, "");
    const pairRe = /^\s*([a-zA-Z0-9_-]+):\s*['"]?(#[0-9a-fA-F]{6})['"]?\s*$/gm;
    let m: RegExpExecArray | null;
    while ((m = pairRe.exec(body))) kv[m[1].toLowerCase()] = normHex(m[2]);
  }

  // JSON payload (either a brief or a token/color object).
  if (filename?.toLowerCase().endsWith(".json") || text.trim().startsWith("{")) {
    try {
      const obj = JSON.parse(text) as Record<string, unknown>;
      if (obj && typeof obj === "object") {
        if (typeof obj.name === "string" && !name) name = obj.name;
        const colors = (obj.colors ?? obj) as Record<string, unknown>;
        for (const k of ["primary", "secondary", "accent", "tertiary"]) {
          const val = colors?.[k];
          if (typeof val === "string" && /^#[0-9a-fA-F]{6}$/.test(val)) {
            kv[k] = normHex(val);
          }
        }
      }
    } catch {
      /* not JSON — ignore */
    }
  }

  if (!name) {
    const heading = text.match(/^#\s+(.+)$/m);
    if (heading) name = heading[1].trim();
  }
  if (!name && filename) name = prettifyName(filename);
  if (!name) name = "Imported system";

  const allHexes = Array.from(
    new Set((text.match(HEX_RE) ?? []).map(normHex)),
  );

  const primary =
    kv.primary ||
    kv["surface-tint"] ||
    [...allHexes].sort((a, b) => vividness(b) - vividness(a))[0] ||
    "#3525CD";
  const accentCandidate = kv.accent || kv.tertiary || kv["surface-tint"];
  const secondaryCandidate = kv.secondary;

  const industryRaw = INDUSTRIES.find((i) => lower.includes(i)) ?? "saas";

  return {
    name,
    industry: industryRaw === "ecommerce" ? "e-commerce" : industryRaw,
    tone: detectTone(lower),
    colors: {
      primary,
      secondary:
        secondaryCandidate && secondaryCandidate !== primary
          ? secondaryCandidate
          : undefined,
      accent:
        accentCandidate && accentCandidate !== primary
          ? accentCandidate
          : undefined,
    },
    fontPreference: detectFont(lower),
    darkMode: !/light[- ]first/.test(lower),
    palette: allHexes.slice(0, 6),
    source: "file",
    sourceName: filename,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function colorDist(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number },
): number {
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);
}

/** Quantize an image to its dominant, visually-distinct colors. */
export async function extractPaletteFromImage(file: File): Promise<string[]> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 96;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const cw = Math.max(1, Math.round(bitmap.width * scale));
  const ch = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  ctx.drawImage(bitmap, 0, 0, cw, ch);
  bitmap.close();

  const { data } = ctx.getImageData(0, 0, cw, ch);
  const buckets = new Map<
    string,
    { count: number; r: number; g: number; b: number }
  >();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 125) continue; // skip transparent
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const key = `${r >> 3}-${g >> 3}-${b >> 3}`;
    const existing = buckets.get(key);
    if (existing) existing.count++;
    else buckets.set(key, { count: 1, r, g, b });
  }

  const sorted = [...buckets.values()].sort((a, b) => b.count - a.count);
  const picked: { r: number; g: number; b: number }[] = [];
  for (const c of sorted) {
    if (picked.every((p) => colorDist(p, c) > 44)) picked.push(c);
    if (picked.length >= 6) break;
  }
  return picked.map((c) => rgbToHex(c.r, c.g, c.b));
}

/** Build a brief from an extracted image palette. */
export function briefFromPalette(
  palette: string[],
  name: string,
  sourceName?: string,
): ExtractedBrief {
  const byVivid = [...palette].sort((a, b) => vividness(b) - vividness(a));
  const primary = byVivid[0] ?? "#3525CD";
  const accent = byVivid.find((h) => colorDistHex(h, primary) > 40);
  const secondary = byVivid.find(
    (h) => h !== primary && h !== accent && colorDistHex(h, primary) > 40,
  );
  return {
    name,
    industry: "saas",
    tone: "bold",
    colors: { primary, accent, secondary },
    fontPreference: "auto",
    darkMode: true,
    palette,
    source: "image",
    sourceName,
  };
}

function colorDistHex(a: string, b: string): number {
  const pa = { r: hx(a, 1), g: hx(a, 3), b: hx(a, 5) };
  const pb = { r: hx(b, 1), g: hx(b, 3), b: hx(b, 5) };
  return colorDist(pa, pb);
}
function hx(hex: string, i: number): number {
  return parseInt(hex.slice(i, i + 2), 16);
}

export function prettifyFileName(filename: string): string {
  return prettifyName(filename);
}
