"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  KeyRound,
  Database,
  Shapes as Figma,
  Loader2,
  BadgeCheck,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { useDesignSystems } from "@/hooks/use-design-system";
import { useIntegrations } from "@/hooks/use-integrations";

export default function SettingsPage() {
  const { toast } = useToast();
  const { systems } = useDesignSystems();

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8 sm:py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Integrations and workspace preferences.
        </p>
      </header>

      <div className="flex flex-col gap-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-4 text-primary" /> AI provider
            </CardTitle>
            <CardDescription>
              Powers token generation, component docs, and file/image
              recognition. Gemini is used first, then Claude, else a local
              generator.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Integration
              label="GEMINI_API_KEY"
              note="Set in the server environment. Model via GEMINI_MODEL (default gemini-2.0-flash)."
            />
            <Integration
              label="ANTHROPIC_API_KEY"
              note="Fallback provider. Falls back to the local generator when neither is set."
            />
          </CardContent>
        </Card>

        <FigmaIntegration />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="size-4 text-primary" /> Supabase
            </CardTitle>
            <CardDescription>Auth, database & storage for your systems.</CardDescription>
          </CardHeader>
          <CardContent>
            <Integration
              label="NEXT_PUBLIC_SUPABASE_URL"
              note="Not configured — systems are stored locally in your browser."
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Workspace</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">{systems.length} design systems stored locally</p>
              <p className="text-xs text-muted-foreground">
                Clears your in-browser systems. This cannot be undone.
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.localStorage.removeItem("designforge:systems:v1");
                  toast({ variant: "info", title: "Local systems cleared", description: "Reload to re-seed samples." });
                }
              }}
            >
              Clear data
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function FigmaIntegration() {
  const { toast } = useToast();
  const { integrations, ready, setFigmaKey, clearFigmaKey } = useIntegrations();
  const [keyInput, setKeyInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifiedAs, setVerifiedAs] = useState<string | null>(null);

  const saved = Boolean(integrations.figmaApiKey);

  // Prefill the field from the stored key once loaded.
  useEffect(() => {
    if (ready) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setKeyInput(integrations.figmaApiKey ?? "");
    }
  }, [ready, integrations.figmaApiKey]);

  const verify = async () => {
    const apiKey = keyInput.trim();
    if (!apiKey) return;
    setVerifying(true);
    setVerifiedAs(null);
    try {
      const res = await fetch("/api/figma/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Invalid token");
      const who = data.user?.handle || data.user?.email || "your account";
      setVerifiedAs(who);
      // A valid token is worth saving immediately.
      setFigmaKey(apiKey);
      toast({
        variant: "success",
        title: "Figma connected",
        description: `Verified & saved as ${who}.`,
      });
    } catch (e) {
      toast({ variant: "error", title: "Verification failed", description: (e as Error).message });
    } finally {
      setVerifying(false);
    }
  };

  const save = () => {
    setFigmaKey(keyInput);
    toast({
      variant: "success",
      title: keyInput.trim() ? "Figma key saved" : "Figma key removed",
    });
  };

  const remove = () => {
    clearFigmaKey();
    setKeyInput("");
    setVerifiedAs(null);
    toast({ variant: "info", title: "Figma key removed" });
  };

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Figma className="size-4 text-primary" /> Figma
          </CardTitle>
          <CardDescription>
            Bidirectional token &amp; component sync. Paste a personal access
            token to push variables to real files.
          </CardDescription>
        </div>
        {saved ? (
          <Badge variant="success">
            <CheckCircle2 className="size-3" /> Connected
          </Badge>
        ) : (
          <Badge variant="neutral">
            <XCircle className="size-3" /> Not set
          </Badge>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="figma-key">Personal access token</Label>
          <div className="flex gap-2">
            <Input
              id="figma-key"
              type="password"
              autoComplete="off"
              placeholder="figd_…"
              value={keyInput}
              onChange={(e) => {
                setKeyInput(e.target.value);
                setVerifiedAs(null);
              }}
              className="font-mono"
            />
            <Button variant="secondary" onClick={verify} disabled={verifying || !keyInput.trim()}>
              {verifying ? <Loader2 className="size-4 animate-spin" /> : <BadgeCheck className="size-4" />}
              {verifying ? "Verifying…" : "Verify"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Stored only in this browser and sent to Figma via the app&apos;s API
            routes. Create one at figma.com → Settings → Security → Personal
            access tokens (needs the variables scope to write).
          </p>
        </div>

        {verifiedAs && (
          <p className="flex items-center gap-1.5 text-xs text-[color:var(--success)]">
            <CheckCircle2 className="size-3.5" /> Verified as {verifiedAs}
          </p>
        )}

        <div className="flex gap-2">
          <Button onClick={save} disabled={keyInput.trim() === (integrations.figmaApiKey ?? "")}>
            Save
          </Button>
          {saved && (
            <Button variant="ghost" onClick={remove}>
              <Trash2 className="size-4" />
              Remove
            </Button>
          )}
        </div>

        <Integration
          label="FIGMA_API_KEY (server env)"
          note="Optional server-side fallback used when no key is set here."
        />
      </CardContent>
    </Card>
  );
}

function Integration({ label, note }: { label: string; note: string }) {
  // Server-only secrets — surface the variable name and guidance, not values.
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/20 p-3.5">
      <div>
        <p className="font-mono text-xs">{label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
      </div>
      <Badge variant="neutral">Env</Badge>
    </div>
  );
}
