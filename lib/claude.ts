import Anthropic from "@anthropic-ai/sdk";
import { generateDesignSystemLocal } from "./generator";
import { localComponentDoc } from "./component-docs";
import { diffTokens, flattenTokens, summarizeChanges } from "./tokens";
import type { Brief, ComponentDoc, DesignTokens, TokenChange } from "./types";

export const DS_GENERATOR_SYSTEM = `You are an expert design system architect with 15+ years of experience building design systems for top-tier product companies. You understand design tokens deeply, including the W3C DTCG standard format.

Your job: take a brand brief and generate a complete, production-ready design token system.

Rules:
- Output ONLY valid JSON in the exact DTCG format specified. No prose, no markdown, no explanation.
- Generate a full color scale (50 through 950) for each color using proper HSL-based progression.
- Semantic tokens must reference primitive tokens by name, not hardcode hex values.
- Typography scale must be harmonious (use a 1.25 or 1.333 type ratio).
- Spacing must follow a 4px base grid.
- Every token must have a $description field explaining its purpose.
- Ensure WCAG AA contrast ratios between background and foreground tokens.
- Match the tone: minimal = more neutral grays, less saturated; bold = strong contrast, vivid accent; playful = warm, saturated, rounded feel.`;

export const COMPONENT_DOC_SYSTEM = `You are a senior technical writer specializing in design system documentation. You write clear, precise, and actionable documentation for UI components.

Your job: given a component name and its design tokens, generate complete documentation.

Rules:
- Output ONLY valid JSON matching the ComponentDoc interface. No prose, no markdown wrappers.
- Do/Don't lists must be specific and actionable (not generic like "use it consistently").
- Code examples must use React with TypeScript and the component's actual props.
- Accessibility section must reference specific WCAG criteria (e.g., "WCAG 2.1 AA 1.4.3").
- Props table must be exhaustive including HTML native props when relevant.
- Tone: professional, direct, never marketing-speak.`;

export const CHANGELOG_SYSTEM = `You are a precise technical writer. Given two versions of a design token object, generate a concise changelog in plain English.
Output format: JSON array of change objects with fields: type ("added"|"modified"|"removed"), token (token path), description (what changed and why it matters).
Be specific: include old and new values for modifications.`;

export const MODEL = "claude-sonnet-4-6";

export function hasAnthropicKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let _client: Anthropic | null = null;
function client(): Anthropic {
  if (!_client) {
    _client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return _client;
}

function briefToPrompt(brief: Brief): string {
  return `Generate a complete design token system for this brand:

Name: ${brief.name}
Industry: ${brief.industry}
Tone: ${brief.tone}
Primary color: ${brief.colors.primary}
${brief.colors.secondary ? `Secondary color: ${brief.colors.secondary}` : ""}
${brief.colors.accent ? `Accent color: ${brief.colors.accent}` : ""}
Font preference: ${brief.fontPreference || "auto"}
Dark mode support: ${brief.darkMode}

Return the complete DTCG token object. Start directly with the JSON object.`;
}

function extractJson(text: string): string {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fence ? fence[1] : text;
  const start = body.indexOf("{");
  const startArr = body.indexOf("[");
  const begin =
    startArr !== -1 && (startArr < start || start === -1) ? startArr : start;
  const lastObj = body.lastIndexOf("}");
  const lastArr = body.lastIndexOf("]");
  const end = Math.max(lastObj, lastArr);
  return begin !== -1 && end !== -1 ? body.slice(begin, end + 1) : body;
}

/**
 * Generate a design system. Uses Claude when ANTHROPIC_API_KEY is set,
 * otherwise falls back to the deterministic local generator so the product
 * always works end-to-end.
 */
export async function generateDesignSystem(brief: Brief): Promise<DesignTokens> {
  if (!hasAnthropicKey()) return generateDesignSystemLocal(brief);
  try {
    const response = await client().messages.create({
      model: MODEL,
      max_tokens: 8000,
      system: DS_GENERATOR_SYSTEM,
      messages: [{ role: "user", content: briefToPrompt(brief) }],
    });
    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    return JSON.parse(extractJson(text)) as DesignTokens;
  } catch {
    // Any API/parse failure degrades gracefully to the local generator.
    return generateDesignSystemLocal(brief);
  }
}

/**
 * Generate a changelog describing what changed between two token versions.
 * Uses Claude when a key is present (for a richer narrative), otherwise —
 * and on any failure — falls back to a deterministic local summary computed
 * from the structural diff.
 */
export async function generateChangelog(
  prev: DesignTokens,
  next: DesignTokens,
): Promise<string> {
  const changes = diffTokens(prev, next);
  if (changes.length === 0) return "No token changes.";

  const headline = summarizeChanges(changes);
  if (!hasAnthropicKey()) return headline;

  try {
    const response = await client().messages.create({
      model: MODEL,
      max_tokens: 1000,
      system: CHANGELOG_SYSTEM,
      messages: [
        {
          role: "user",
          content: `Previous token values (flattened path -> value):
${JSON.stringify(flattenTokens(prev))}

New token values (flattened path -> value):
${JSON.stringify(flattenTokens(next))}

Return the JSON array of change objects. Start directly with the array.`,
        },
      ],
    });
    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    const parsed = JSON.parse(extractJson(text)) as TokenChange[];
    const notes = parsed
      .map((c) => c?.description?.trim())
      .filter(Boolean)
      .slice(0, 3);
    return notes.length ? `${headline} ${notes.join(" ")}` : headline;
  } catch {
    return headline;
  }
}

export async function generateComponentDoc(
  componentName: string,
  tokens: DesignTokens,
  figmaContext?: string,
): Promise<ComponentDoc> {
  if (!hasAnthropicKey()) return localComponentDoc(componentName);
  try {
    const response = await client().messages.create({
      model: MODEL,
      max_tokens: 2000,
      system: COMPONENT_DOC_SYSTEM,
      messages: [
        {
          role: "user",
          content: `Generate complete documentation for the "${componentName}" component.

Available design tokens (relevant subset):
${JSON.stringify(tokens.color.component, null, 2)}

${figmaContext ? `Figma context:\n${figmaContext}` : ""}

Return the ComponentDoc JSON object. Start directly with the JSON.`,
        },
      ],
    });
    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    return JSON.parse(extractJson(text)) as ComponentDoc;
  } catch {
    return localComponentDoc(componentName);
  }
}
