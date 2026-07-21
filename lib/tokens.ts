import type { DesignTokens, DTCGToken, TokenChange } from "./types";

function isToken(v: unknown): v is DTCGToken {
  return Boolean(v) && typeof v === "object" && v !== null && "$value" in v;
}

/** Export tokens as CSS custom properties. */
export function tokensToCSSVariables(tokens: DesignTokens): string {
  const lines: string[] = [":root {"];

  function flatten(obj: Record<string, unknown>, prefix = ""): void {
    for (const [key, value] of Object.entries(obj)) {
      if (isToken(value)) {
        const varName = `--${prefix}${key}`
          .replace(/\//g, "-")
          .replace(/\s+/g, "-")
          .toLowerCase();
        lines.push(`  ${varName}: ${value.$value};`);
      } else if (value && typeof value === "object") {
        flatten(value as Record<string, unknown>, `${prefix}${key}-`);
      }
    }
  }

  flatten(tokens as unknown as Record<string, unknown>);
  lines.push("}");
  return lines.join("\n");
}

/** Export as DTCG JSON (W3C standard). */
export function tokensToDTCG(tokens: DesignTokens): string {
  return JSON.stringify(tokens, null, 2);
}

/** Export as Tailwind theme extension. */
export function tokensToTailwind(tokens: DesignTokens): string {
  const colors: Record<string, string> = {};
  const walk = (obj: Record<string, unknown>, prefix = "") => {
    for (const [k, v] of Object.entries(obj)) {
      if (isToken(v) && v.$type === "color") {
        colors[`${prefix}${k}`] = String(v.$value);
      } else if (v && typeof v === "object" && !isToken(v)) {
        walk(v as Record<string, unknown>, "");
      }
    }
  };
  walk(tokens.color as unknown as Record<string, unknown>);
  return `import type { Config } from "tailwindcss";

export default {
  theme: {
    extend: {
      colors: ${JSON.stringify(colors, null, 8)},
    },
  },
} satisfies Partial<Config>;`;
}

/** Export as Style Dictionary config. */
export function tokensToStyleDictionary(): object {
  return {
    source: ["tokens/**/*.json"],
    platforms: {
      css: {
        transformGroup: "css",
        buildPath: "build/css/",
        files: [{ destination: "variables.css", format: "css/variables" }],
      },
      ios: {
        transformGroup: "ios-swift",
        buildPath: "build/ios/",
        files: [
          { destination: "StyleDictionary.swift", format: "ios-swift/class.swift" },
        ],
      },
      android: {
        transformGroup: "android",
        buildPath: "build/android/",
        files: [{ destination: "colors.xml", format: "android/colors" }],
      },
    },
  };
}

/** Flatten tokens into path → value pairs for diffing & counting. */
export function flattenTokens(tokens: DesignTokens): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  const walk = (obj: Record<string, unknown>, path: string[] = []) => {
    for (const [k, v] of Object.entries(obj)) {
      if (isToken(v)) {
        out[[...path, k].join(".")] = v.$value;
      } else if (v && typeof v === "object") {
        walk(v as Record<string, unknown>, [...path, k]);
      }
    }
  };
  walk(tokens as unknown as Record<string, unknown>);
  return out;
}

export function countTokens(tokens: DesignTokens): number {
  return Object.keys(flattenTokens(tokens)).length;
}

/** Compute a local changelog between two token versions. */
export function diffTokens(prev: DesignTokens, next: DesignTokens): TokenChange[] {
  const a = flattenTokens(prev);
  const b = flattenTokens(next);
  const changes: TokenChange[] = [];
  for (const key of Object.keys(b)) {
    if (!(key in a)) {
      changes.push({ type: "added", token: key, description: `Added with value ${b[key]}.` });
    } else if (a[key] !== b[key]) {
      changes.push({
        type: "modified",
        token: key,
        description: `Changed from ${a[key]} to ${b[key]}.`,
      });
    }
  }
  for (const key of Object.keys(a)) {
    if (!(key in b)) {
      changes.push({ type: "removed", token: key, description: `Removed (was ${a[key]}).` });
    }
  }
  return changes;
}

/** Tally a change set by type. */
export function changeCounts(changes: TokenChange[]): Record<TokenChange["type"], number> {
  const counts = { added: 0, modified: 0, removed: 0 };
  for (const c of changes) counts[c.type]++;
  return counts;
}

/** A concise, human-readable one-line summary of a change set. */
export function summarizeChanges(changes: TokenChange[]): string {
  if (!changes.length) return "No token changes.";
  const counts = changeCounts(changes);
  const parts: string[] = [];
  if (counts.modified) parts.push(`${counts.modified} modified`);
  if (counts.added) parts.push(`${counts.added} added`);
  if (counts.removed) parts.push(`${counts.removed} removed`);
  return `${parts.join(", ")} token${changes.length === 1 ? "" : "s"}.`;
}
