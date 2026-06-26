import { NextRequest } from "next/server";
import { isFigmaConfigured, pushTokensToFigma } from "@/lib/figma-mcp";
import type { DesignTokens } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  let body: { fileId?: string; tokens?: DesignTokens };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { fileId, tokens } = body;
  if (!fileId || !tokens) {
    return Response.json(
      { error: "fileId and tokens are required." },
      { status: 422 },
    );
  }

  try {
    const result = await pushTokensToFigma(fileId, tokens);
    return Response.json({
      pushed: result.pushed,
      mocked: !isFigmaConfigured(),
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    return Response.json(
      { error: (err as Error).message || "Figma push failed." },
      { status: 502 },
    );
  }
}
