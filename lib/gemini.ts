// Google Gemini (Generative Language API) client via REST — no extra deps.
// Used as the primary AI provider when a Gemini key is present, with graceful
// fallback to Anthropic and then the deterministic local generators.
//
// Set GEMINI_API_KEY (or GOOGLE_GENERATIVE_AI_API_KEY / GOOGLE_API_KEY).
// Override the model with GEMINI_MODEL (default: gemini-2.0-flash).

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

export function geminiKey(): string | undefined {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    undefined
  );
}

export function hasGeminiKey(): boolean {
  return Boolean(geminiKey());
}

export type GeminiPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

interface GeminiOptions {
  json?: boolean;
  maxOutputTokens?: number;
  temperature?: number;
}

export async function geminiGenerate(
  system: string,
  parts: GeminiPart[],
  opts: GeminiOptions = {},
): Promise<string> {
  const key = geminiKey();
  if (!key) throw new Error("No Gemini API key configured");

  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: opts.temperature ?? 0.7,
      maxOutputTokens: opts.maxOutputTokens ?? 8192,
      ...(opts.json ? { responseMimeType: "application/json" } : {}),
    },
  };

  const res = await fetch(
    `${ENDPOINT}/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Gemini API error ${res.status}: ${detail.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("") ?? "";
  if (!text) throw new Error("Gemini returned no text");
  return text;
}
