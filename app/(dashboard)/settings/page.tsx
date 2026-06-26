"use client";

import { CheckCircle2, XCircle, KeyRound, Database, Shapes as Figma } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { useDesignSystems } from "@/hooks/use-design-system";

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
              <KeyRound className="size-4 text-primary" /> Claude API
            </CardTitle>
            <CardDescription>
              Powers AI token generation and component documentation.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Integration
              label="ANTHROPIC_API_KEY"
              note="Set in the server environment. Falls back to the local generator when absent."
            />
            <div className="flex flex-col gap-2">
              <Label htmlFor="model">Model</Label>
              <Input id="model" value="claude-sonnet-4-6" readOnly className="font-mono" />
            </div>
          </CardContent>
        </Card>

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
            <CardTitle className="flex items-center gap-2">
              <Figma className="size-4 text-primary" /> Figma
            </CardTitle>
            <CardDescription>Bidirectional token & component sync.</CardDescription>
          </CardHeader>
          <CardContent>
            <Integration
              label="FIGMA_API_KEY"
              note="Not configured — pushes run in mock mode."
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

function Integration({ label, note }: { label: string; note: string }) {
  // In this environment these are server-only secrets; we surface status, not values.
  const configured = false;
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/20 p-3.5">
      <div>
        <p className="font-mono text-xs">{label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
      </div>
      {configured ? (
        <Badge variant="success">
          <CheckCircle2 className="size-3" /> Connected
        </Badge>
      ) : (
        <Badge variant="neutral">
          <XCircle className="size-3" /> Not set
        </Badge>
      )}
    </div>
  );
}
