import { NextRequest } from "next/server";
import { verifyFigmaKey } from "@/lib/figma-mcp";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  let body: { apiKey?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const apiKey = req.headers.get("x-figma-token") ?? body.apiKey;
  if (!apiKey) {
    return Response.json({ error: "apiKey is required." }, { status: 422 });
  }

  try {
    const user = await verifyFigmaKey(apiKey);
    return Response.json({ ok: true, user });
  } catch (err) {
    return Response.json(
      { ok: false, error: (err as Error).message || "Verification failed." },
      { status: 400 },
    );
  }
}
