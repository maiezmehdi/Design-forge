import { NextRequest } from "next/server";
import { generateComponentDoc } from "@/lib/claude";
import type { DesignTokens } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  let body: { componentName?: string; tokens?: DesignTokens; figmaContext?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { componentName, tokens, figmaContext } = body;
  if (!componentName || !tokens) {
    return Response.json(
      { error: "componentName and tokens are required." },
      { status: 422 },
    );
  }

  try {
    const doc = await generateComponentDoc(componentName, tokens, figmaContext);
    return Response.json({ doc });
  } catch (err) {
    return Response.json(
      { error: (err as Error).message || "Documentation failed." },
      { status: 500 },
    );
  }
}
