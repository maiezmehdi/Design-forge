import { NextRequest } from "next/server";
import { isFigmaConfigured, pullComponentsFromFigma } from "@/lib/figma-mcp";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  let body: { fileId?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.fileId) {
    return Response.json({ error: "fileId is required." }, { status: 422 });
  }

  try {
    const components = await pullComponentsFromFigma(body.fileId);
    return Response.json({ components, mocked: !isFigmaConfigured() });
  } catch (err) {
    return Response.json(
      { error: (err as Error).message || "Figma pull failed." },
      { status: 502 },
    );
  }
}
