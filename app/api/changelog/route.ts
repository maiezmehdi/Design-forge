import { NextRequest } from "next/server";
import { generateChangelog } from "@/lib/claude";
import type { DesignTokens } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  let body: { prev?: DesignTokens; next?: DesignTokens };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { prev, next } = body;
  if (!prev || !next) {
    return Response.json(
      { error: "prev and next token objects are required." },
      { status: 422 },
    );
  }

  try {
    const changelog = await generateChangelog(prev, next);
    return Response.json({ changelog });
  } catch (err) {
    return Response.json(
      { error: (err as Error).message || "Changelog generation failed." },
      { status: 500 },
    );
  }
}
