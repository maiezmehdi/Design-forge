// Figma integration. Converts DTCG tokens into a complete Figma Variables
// payload — every collection, correct resolved types, per-variable
// descriptions (the "comments" designers see in Figma), primitive aliases,
// and Light/Dark modes — then pushes it.
//
// A real push requires FIGMA_API_KEY (maps to the Figma Variables REST API,
// POST /v1/files/:key/variables). Without a key the full mapping is still
// computed and summarized so the flow is demonstrable in mock mode.
//
// Setup (local MCP): npx figma-developer-mcp --figma-api-key=YOUR_KEY

import { SCALE_STEPS } from "./color";
import type { DesignTokens, DTCGToken, DTCGType, TokenGroup } from "./types";

export function isFigmaConfigured(): boolean {
  return Boolean(process.env.FIGMA_API_KEY);
}

export type FigmaType = "COLOR" | "FLOAT" | "STRING";

interface FigmaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export type FigmaValue =
  | { kind: "COLOR"; value: FigmaColor }
  | { kind: "FLOAT"; value: number }
  | { kind: "STRING"; value: string }
  | { kind: "ALIAS"; variable: string }; // references another variable by name

export interface FigmaVariable {
  name: string;
  collection: string;
  resolvedType: FigmaType;
  description: string;
  valuesByMode: Record<string, FigmaValue>;
}

export interface FigmaCollection {
  name: string;
  modes: string[];
}

export interface PushCollectionStat {
  name: string;
  variables: number;
  modes: string[];
}

export interface PushSummary {
  totalVariables: number;
  aliasCount: number;
  withDescriptions: number;
  modes: string[];
  collections: PushCollectionStat[];
}

export interface FigmaPushPlan {
  collections: FigmaCollection[];
  variables: FigmaVariable[];
  summary: PushSummary;
}

const LIGHT = "Light";
const DARK = "Dark";

function hexToFigmaColor(hex: string): FigmaColor {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return { r, g, b, a: 1 };
}

/** DTCG type → Figma resolved variable type. */
function figmaType(type: DTCGType): FigmaType {
  if (type === "color") return "COLOR";
  if (type === "fontFamily" || type === "string") return "STRING";
  return "FLOAT"; // dimension, number, fontWeight
}

/** Convert a dimension/number token value to a Figma FLOAT (px, unitless). */
function toFloat(value: string | number): number {
  if (typeof value === "number") return value;
  const match = value.trim().match(/^(-?[\d.]+)\s*(px|rem|em)?$/);
  if (!match) return 0;
  const n = parseFloat(match[1]);
  if (match[2] === "rem" || match[2] === "em") {
    return Math.round(n * 16 * 1000) / 1000;
  }
  return n;
}

function primitiveValue(token: DTCGToken, type: FigmaType): FigmaValue {
  if (type === "COLOR") {
    return { kind: "COLOR", value: hexToFigmaColor(String(token.$value)) };
  }
  if (type === "STRING") return { kind: "STRING", value: String(token.$value) };
  return { kind: "FLOAT", value: toFloat(token.$value) };
}

// Mirror a scale step to its opposite end (50<->950, 100<->900, ...) for a
// principled Light -> Dark inversion of neutral-based semantic colors.
function invertStep(step: number): number {
  const i = SCALE_STEPS.indexOf(step as (typeof SCALE_STEPS)[number]);
  if (i === -1) return step;
  return SCALE_STEPS[SCALE_STEPS.length - 1 - i];
}

/**
 * Build a complete Figma Variables push plan from a DTCG token object.
 * `darkMode` adds a Dark mode to the Semantics collection with values derived
 * by inverting the neutral ramp for background/foreground/border groups.
 */
export function buildFigmaPushPlan(
  tokens: DesignTokens,
  darkMode: boolean,
): FigmaPushPlan {
  const variables: FigmaVariable[] = [];

  const collections: FigmaCollection[] = [
    { name: "Primitives", modes: [LIGHT] },
    { name: "Semantics", modes: darkMode ? [LIGHT, DARK] : [LIGHT] },
    { name: "Components", modes: [LIGHT] },
    { name: "Typography", modes: [LIGHT] },
    { name: "Spacing", modes: [LIGHT] },
    { name: "Radius", modes: [LIGHT] },
    { name: "Elevation", modes: [LIGHT] },
    { name: "Border", modes: [LIGHT] },
    { name: "Opacity", modes: [LIGHT] },
    { name: "Breakpoints", modes: [LIGHT] },
    { name: "Motion", modes: [LIGHT] },
    { name: "Z-Index", modes: [LIGHT] },
  ];

  // Map primitive hex -> variable name so semantic/component colors can alias
  // primitives instead of duplicating raw hex values.
  const primitiveNameByHex = new Map<string, string>();
  for (const [name, token] of Object.entries(tokens.color.primitive)) {
    if (token.$type === "color") {
      primitiveNameByHex.set(
        String(token.$value).toLowerCase(),
        `color/primitive/${name}`,
      );
    }
    variables.push({
      name: `color/primitive/${name}`,
      collection: "Primitives",
      resolvedType: "COLOR",
      description: token.$description ?? "",
      valuesByMode: { [LIGHT]: primitiveValue(token, "COLOR") },
    });
  }

  const neutralStepOf = (variableName: string): number | null => {
    const m = variableName.match(/\/neutral-(\d+)$/);
    return m ? Number(m[1]) : null;
  };

  // Emit a semantic/component color, aliasing a primitive when the hex matches.
  const emitSemanticColor = (
    fullName: string,
    collection: string,
    token: DTCGToken,
    group: string,
  ) => {
    const hex = String(token.$value).toLowerCase();
    const aliasName = primitiveNameByHex.get(hex);
    const light: FigmaValue = aliasName
      ? { kind: "ALIAS", variable: aliasName }
      : { kind: "COLOR", value: hexToFigmaColor(hex) };

    const valuesByMode: Record<string, FigmaValue> = { [LIGHT]: light };

    if (darkMode && collection === "Semantics") {
      const invertable = ["background", "foreground", "border"].includes(group);
      const step = aliasName ? neutralStepOf(aliasName) : null;
      if (invertable && step !== null) {
        valuesByMode[DARK] = {
          kind: "ALIAS",
          variable: `color/primitive/neutral-${invertStep(step)}`,
        };
      } else {
        valuesByMode[DARK] = light; // brand/status stay constant across modes
      }
    }

    variables.push({
      name: fullName,
      collection,
      resolvedType: "COLOR",
      description: token.$description ?? "",
      valuesByMode,
    });
  };

  for (const [group, entries] of Object.entries(tokens.color.semantic)) {
    for (const [name, token] of Object.entries(entries as TokenGroup)) {
      emitSemanticColor(
        `color/semantic/${group}/${name}`,
        "Semantics",
        token,
        group,
      );
    }
  }

  for (const [group, entries] of Object.entries(tokens.color.component)) {
    for (const [name, token] of Object.entries(entries as TokenGroup)) {
      emitSemanticColor(
        `color/component/${group}/${name}`,
        "Components",
        token,
        group,
      );
    }
  }

  // Non-color collections — a generic group walker.
  const pushGroup = (
    group: TokenGroup,
    collection: string,
    prefix: string,
  ) => {
    for (const [name, token] of Object.entries(group)) {
      const type = figmaType(token.$type);
      variables.push({
        name: `${prefix}/${name}`,
        collection,
        resolvedType: type,
        description: token.$description ?? "",
        valuesByMode: { [LIGHT]: primitiveValue(token, type) },
      });
    }
  };

  pushGroup(tokens.typography.fontFamily, "Typography", "font/family");
  pushGroup(tokens.typography.fontSize, "Typography", "font/size");
  pushGroup(tokens.typography.fontWeight, "Typography", "font/weight");
  pushGroup(tokens.typography.lineHeight, "Typography", "font/leading");
  pushGroup(tokens.typography.letterSpacing, "Typography", "font/tracking");
  pushGroup(tokens.spacing, "Spacing", "space");
  pushGroup(tokens.borderRadius, "Radius", "radius");
  pushGroup(tokens.shadow, "Elevation", "shadow");
  pushGroup(tokens.borderWidth ?? {}, "Border", "border/width");
  pushGroup(tokens.opacity ?? {}, "Opacity", "opacity");
  pushGroup(tokens.breakpoint ?? {}, "Breakpoints", "breakpoint");
  pushGroup(tokens.duration ?? {}, "Motion", "motion/duration");
  pushGroup(tokens.easing ?? {}, "Motion", "motion/easing");
  pushGroup(tokens.zIndex, "Z-Index", "z");

  // Summary.
  const aliasCount = variables.filter((v) =>
    Object.values(v.valuesByMode).some((m) => m.kind === "ALIAS"),
  ).length;
  const withDescriptions = variables.filter((v) => v.description.trim()).length;
  const collectionStats: PushCollectionStat[] = collections
    .map((c) => ({
      name: c.name,
      modes: c.modes,
      variables: variables.filter((v) => v.collection === c.name).length,
    }))
    .filter((c) => c.variables > 0);

  return {
    collections,
    variables,
    summary: {
      totalVariables: variables.length,
      aliasCount,
      withDescriptions,
      modes: darkMode ? [LIGHT, DARK] : [LIGHT],
      collections: collectionStats,
    },
  };
}

/** Total number of Figma variables a token set maps to. */
export function countFigmaVariables(tokens: DesignTokens): number {
  return buildFigmaPushPlan(tokens, false).summary.totalVariables;
}

/** Summarize what a push would send, for the sync panel UI. */
export function figmaPushSummary(
  tokens: DesignTokens,
  darkMode: boolean,
): PushSummary {
  return buildFigmaPushPlan(tokens, darkMode).summary;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
// The Figma REST boundary is intentionally loosely typed.
function toRestPayload(plan: FigmaPushPlan): any {
  return {
    variableCollections: plan.collections.map((c) => ({
      action: "CREATE",
      name: c.name,
      modes: c.modes,
    })),
    variables: plan.variables.map((v) => ({
      action: "CREATE",
      name: v.name,
      variableCollection: v.collection,
      resolvedType: v.resolvedType,
      description: v.description,
      valuesByMode: v.valuesByMode,
    })),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Resolve the Figma token: an explicit key (from Settings) wins over env. */
function resolveFigmaKey(apiKey?: string): string | undefined {
  return apiKey?.trim() || process.env.FIGMA_API_KEY || undefined;
}

async function figmaError(response: Response): Promise<Error> {
  const detail = await response.text().catch(() => "");
  return new Error(
    `Figma API error ${response.status}: ${detail.slice(0, 240) || response.statusText}`,
  );
}

type FileAccess = "ok" | "forbidden" | "notfound" | "unknown";

/** Probe file access via GET /v1/files (available on all plans). */
async function checkFileAccess(fileId: string, key: string): Promise<FileAccess> {
  try {
    const res = await fetch(
      `https://api.figma.com/v1/files/${fileId}?depth=1`,
      { headers: { "X-Figma-Token": key } },
    );
    if (res.ok) return "ok";
    if (res.status === 403) return "forbidden";
    if (res.status === 404) return "notfound";
    return "unknown";
  } catch {
    return "unknown";
  }
}

export async function pushTokensToFigma(
  fileId: string,
  tokens: DesignTokens,
  darkMode: boolean,
  apiKey?: string,
): Promise<{ pushed: number; summary: PushSummary; mocked: boolean }> {
  const plan = buildFigmaPushPlan(tokens, darkMode);
  const key = resolveFigmaKey(apiKey);

  if (!key) {
    // Mock path — no Figma key from Settings or env. Full plan still computed.
    return { pushed: plan.summary.totalVariables, summary: plan.summary, mocked: true };
  }

  const response = await fetch(
    `https://api.figma.com/v1/files/${fileId}/variables`,
    {
      method: "POST",
      headers: {
        "X-Figma-Token": key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(toRestPayload(plan)),
    },
  );

  if (response.ok) {
    return { pushed: plan.summary.totalVariables, summary: plan.summary, mocked: false };
  }

  // A 404 from the variables endpoint is ambiguous: bad file ID / no access,
  // OR the file isn't in an Enterprise org (the Variables write API is
  // Enterprise-only and 404s elsewhere). Disambiguate with a file probe.
  if (response.status === 404) {
    const access = await checkFileAccess(fileId, key);
    if (access === "notfound") {
      throw new Error(
        "Figma file not found. Copy just the FILE_ID from the URL figma.com/design/FILE_ID/… (not the whole link).",
      );
    }
    if (access === "forbidden") {
      throw new Error(
        "Your token can't access this file. Use a token from an account that has access to it.",
      );
    }
    if (access === "ok") {
      throw new Error(
        "The file is reachable, but Figma's Variables write API returned 404. That API requires an Enterprise plan (file_variables:write scope) — your file ID and token are correct, the plan doesn't allow variable writes via API.",
      );
    }
  }

  if (response.status === 403) {
    throw new Error(
      "Figma denied the write (403). The token needs the file_variables:write scope and Enterprise access to write variables.",
    );
  }

  throw await figmaError(response);
}

/** Pull component names from a Figma file (mocked when no key is available). */
export async function pullComponentsFromFigma(
  fileId: string,
  apiKey?: string,
): Promise<{ name: string; nodeId: string }[]> {
  const key = resolveFigmaKey(apiKey);
  if (!key) {
    return [
      { name: "Button", nodeId: "1:2" },
      { name: "Input", nodeId: "1:3" },
      { name: "Card", nodeId: "1:4" },
      { name: "Badge", nodeId: "1:5" },
    ];
  }
  const response = await fetch(
    `https://api.figma.com/v1/files/${fileId}/components`,
    { headers: { "X-Figma-Token": key } },
  );
  if (!response.ok) throw await figmaError(response);
  const data = (await response.json()) as {
    meta?: { components?: { name: string; node_id: string }[] };
  };
  return (data.meta?.components ?? []).map((c) => ({
    name: c.name,
    nodeId: c.node_id,
  }));
}

/** Verify a Figma token by calling the /v1/me endpoint. */
export async function verifyFigmaKey(
  apiKey: string,
): Promise<{ handle?: string; email?: string; imgUrl?: string }> {
  const response = await fetch("https://api.figma.com/v1/me", {
    headers: { "X-Figma-Token": apiKey.trim() },
  });
  if (!response.ok) throw await figmaError(response);
  const data = (await response.json()) as {
    handle?: string;
    email?: string;
    img_url?: string;
  };
  return { handle: data.handle, email: data.email, imgUrl: data.img_url };
}
