// Figma integration. Converts DTCG tokens to the Figma Variables API shape and
// pushes them. In session 1 the Figma connection is mocked via FIGMA_API_KEY.
//
// Setup (local MCP): npx figma-developer-mcp --figma-api-key=YOUR_KEY

import { flattenTokens } from "./tokens";
import type { DesignTokens } from "./types";

export function isFigmaConfigured(): boolean {
  return Boolean(process.env.FIGMA_API_KEY);
}

interface FigmaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

function hexToFigmaColor(hex: string): FigmaColor {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return { r, g, b, a: 1 };
}

/* eslint-disable @typescript-eslint/no-explicit-any */
// The Figma Variables API mapping layer is intentionally loosely typed.
export function dtcgToFigmaVariables(tokens: DesignTokens) {
  const collections: any[] = [
    { name: "Primitives", modes: ["Light"] },
    { name: "Semantics", modes: ["Light", "Dark"] },
    { name: "Components", modes: ["Light"] },
  ];
  const variables: any[] = [];
  const modes: any[] = [{ name: "Light" }, { name: "Dark" }];

  // Color primitives → "Primitives" collection
  Object.entries(tokens.color.primitive).forEach(([name, token]) => {
    variables.push({
      name: `color/primitive/${name}`,
      collection: "Primitives",
      resolvedType: "COLOR",
      valuesByMode: { Light: hexToFigmaColor(String(token.$value)) },
    });
  });

  // Semantic tokens → "Semantics" collection
  Object.entries(tokens.color.semantic).forEach(([group, entries]) => {
    Object.entries(entries).forEach(([name, token]) => {
      variables.push({
        name: `color/semantic/${group}/${name}`,
        collection: "Semantics",
        resolvedType: "COLOR",
        valuesByMode: { Light: hexToFigmaColor(String(token.$value)) },
      });
    });
  });

  // Component tokens → "Components" collection
  Object.entries(tokens.color.component).forEach(([group, entries]) => {
    Object.entries(entries).forEach(([name, token]) => {
      variables.push({
        name: `color/component/${group}/${name}`,
        collection: "Components",
        resolvedType: "COLOR",
        valuesByMode: { Light: hexToFigmaColor(String(token.$value)) },
      });
    });
  });

  return { collections, variables, modes };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function pushTokensToFigma(
  fileId: string,
  tokens: DesignTokens,
): Promise<{ pushed: number }> {
  const figmaVariables = dtcgToFigmaVariables(tokens);

  if (!isFigmaConfigured()) {
    // Mocked path for session 1 — no real Figma key configured.
    return { pushed: figmaVariables.variables.length };
  }

  const response = await fetch(
    `https://api.figma.com/v1/files/${fileId}/variables`,
    {
      method: "POST",
      headers: {
        "X-Figma-Token": process.env.FIGMA_API_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        variableCollections: figmaVariables.collections,
        variables: figmaVariables.variables,
        variableModes: figmaVariables.modes,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`Figma API error: ${response.statusText}`);
  }
  return { pushed: figmaVariables.variables.length };
}

/** Pull component names from a Figma file (mocked when unconfigured). */
export async function pullComponentsFromFigma(
  fileId: string,
): Promise<{ name: string; nodeId: string }[]> {
  if (!isFigmaConfigured()) {
    return [
      { name: "Button", nodeId: "1:2" },
      { name: "Input", nodeId: "1:3" },
      { name: "Card", nodeId: "1:4" },
      { name: "Badge", nodeId: "1:5" },
    ];
  }
  const response = await fetch(
    `https://api.figma.com/v1/files/${fileId}/components`,
    { headers: { "X-Figma-Token": process.env.FIGMA_API_KEY! } },
  );
  if (!response.ok) throw new Error(`Figma API error: ${response.statusText}`);
  const data = (await response.json()) as {
    meta?: { components?: { name: string; node_id: string }[] };
  };
  return (data.meta?.components ?? []).map((c) => ({
    name: c.name,
    nodeId: c.node_id,
  }));
}

export function countFigmaVariables(tokens: DesignTokens): number {
  return Object.keys(flattenTokens(tokens)).filter((k) =>
    k.startsWith("color."),
  ).length;
}
