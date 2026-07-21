"use client";

import { useEffect, useState } from "react";
import {
  Check,
  X,
  Sparkles,
  Loader2,
  Code2,
  ChevronDown,
  Pencil,
  Save,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type {
  ComponentDoc,
  DesignTokens,
  PropDef,
  VariantDef,
} from "@/lib/types";

export function ComponentDocCard({
  name,
  tokens,
  initialDoc,
  onPersist,
}: {
  name: string;
  tokens: DesignTokens;
  initialDoc?: ComponentDoc;
  onPersist?: (doc: ComponentDoc) => void;
}) {
  const [doc, setDoc] = useState<ComponentDoc | null>(initialDoc ?? null);
  const [draft, setDraft] = useState<ComponentDoc | null>(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(Boolean(initialDoc));
  const [error, setError] = useState<string | null>(null);

  // Reflect docs generated/edited elsewhere (e.g. "Document all") while idle.
  useEffect(() => {
    if (!editing && initialDoc) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDoc(initialDoc);
    }
  }, [initialDoc, editing]);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ componentName: name, tokens }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed");
      const data = await res.json();
      const generated = data.doc as ComponentDoc;
      setDoc(generated);
      setOpen(true);
      onPersist?.(generated);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = () => {
    if (!doc) return;
    setDraft(structuredClone(doc));
    setEditing(true);
    setOpen(true);
  };

  const saveEdit = () => {
    if (!draft) return;
    setDoc(draft);
    setEditing(false);
    onPersist?.(draft);
  };

  const cancelEdit = () => {
    setEditing(false);
    setDraft(null);
  };

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <CardTitle className="flex items-center gap-2">
            {name}
            {doc && <Badge variant="success">Documented</Badge>}
            {editing && <Badge variant="warning">Editing</Badge>}
          </CardTitle>
          {editing && draft ? (
            <Input
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              placeholder="Short component description"
              className="mt-2"
            />
          ) : (
            <CardDescription className="mt-1">
              {doc?.description ?? "Generate AI documentation for this component."}
            </CardDescription>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!doc ? (
            <Button size="sm" onClick={generate} disabled={loading}>
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              {loading ? "Writing…" : "Document"}
            </Button>
          ) : editing ? (
            <>
              <Button size="sm" variant="ghost" onClick={cancelEdit}>
                <X className="size-4" />
                Cancel
              </Button>
              <Button size="sm" onClick={saveEdit}>
                <Save className="size-4" />
                Save
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" variant="ghost" onClick={startEdit}>
                <Pencil className="size-4" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                aria-label={open ? "Collapse" : "Expand"}
              >
                <ChevronDown
                  className={cn("size-4 transition-transform", open && "rotate-180")}
                />
              </Button>
            </>
          )}
        </div>
      </CardHeader>

      {error && (
        <CardContent>
          <p className="text-sm text-error">{error}</p>
        </CardContent>
      )}

      {doc && open && !editing && <DocView doc={doc} />}
      {editing && draft && <DocEditor draft={draft} onChange={setDraft} />}
    </Card>
  );
}

function DocView({ doc }: { doc: ComponentDoc }) {
  return (
    <CardContent className="df-fade-up flex flex-col gap-6 border-t border-border pt-6">
      <Section title="Usage">
        <p className="text-sm text-foreground/90">{doc.usage}</p>
      </Section>

      <div className="grid gap-4 sm:grid-cols-2">
        <GuideList title="Do" items={doc.dos} positive />
        <GuideList title="Don't" items={doc.donts} />
      </div>

      {doc.variants.length > 0 && (
        <Section title="Variants">
          <div className="flex flex-wrap gap-2">
            {doc.variants.map((v) => (
              <span
                key={v.name}
                className="rounded-lg border border-border bg-secondary/40 px-3 py-1.5 text-xs"
                title={v.description}
              >
                {v.name}
              </span>
            ))}
          </div>
        </Section>
      )}

      {doc.props.length > 0 && (
        <Section title="Props">
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-secondary/50 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Prop</th>
                  <th className="px-3 py-2 font-medium">Type</th>
                  <th className="px-3 py-2 font-medium">Default</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {doc.props.map((p) => (
                  <tr key={p.name}>
                    <td className="px-3 py-2 font-mono">
                      {p.name}
                      {p.required && <span className="ml-1 text-error">*</span>}
                    </td>
                    <td className="px-3 py-2 font-mono text-muted-foreground">
                      {p.type}
                    </td>
                    <td className="px-3 py-2 font-mono text-muted-foreground">
                      {p.default ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      <Section title="Example" icon={<Code2 className="size-3.5" />}>
        <pre className="overflow-x-auto rounded-lg border border-border bg-background/60 p-3.5 font-mono text-xs leading-relaxed text-foreground/90">
          <code>{doc.codeExample}</code>
        </pre>
      </Section>

      <Section title="Accessibility">
        <p className="text-sm text-foreground/80">{doc.accessibility}</p>
      </Section>
    </CardContent>
  );
}

function DocEditor({
  draft,
  onChange,
}: {
  draft: ComponentDoc;
  onChange: (doc: ComponentDoc) => void;
}) {
  const set = (patch: Partial<ComponentDoc>) => onChange({ ...draft, ...patch });

  return (
    <CardContent className="df-fade-up flex flex-col gap-6 border-t border-border pt-6">
      <Field label="Usage">
        <Textarea
          value={draft.usage}
          onChange={(e) => set({ usage: e.target.value })}
          placeholder="When and how to use this component."
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <StringListEditor
          label="Do"
          positive
          items={draft.dos}
          onChange={(dos) => set({ dos })}
        />
        <StringListEditor
          label="Don't"
          items={draft.donts}
          onChange={(donts) => set({ donts })}
        />
      </div>

      <VariantsEditor
        variants={draft.variants}
        onChange={(variants) => set({ variants })}
      />

      <PropsEditor props={draft.props} onChange={(props) => set({ props })} />

      <Field label="Example (JSX)">
        <Textarea
          value={draft.codeExample}
          onChange={(e) => set({ codeExample: e.target.value })}
          className="min-h-32 font-mono text-xs"
          placeholder="<Button variant='primary'>Save</Button>"
        />
      </Field>

      <Field label="Accessibility">
        <Textarea
          value={draft.accessibility}
          onChange={(e) => set({ accessibility: e.target.value })}
          placeholder="e.g. Meets WCAG 2.1 AA 1.4.3 contrast…"
        />
      </Field>
    </CardContent>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {icon}
        {title}
      </h4>
      {children}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </h4>
      {children}
    </div>
  );
}

function StringListEditor({
  label,
  items,
  positive,
  onChange,
}: {
  label: string;
  items: string[];
  positive?: boolean;
  onChange: (items: string[]) => void;
}) {
  const update = (i: number, v: string) => {
    const next = [...items];
    next[i] = v;
    onChange(next);
  };
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const add = () => onChange([...items, ""]);

  return (
    <div
      className={cn(
        "rounded-lg border p-3.5",
        positive
          ? "border-[color:var(--success)]/25 bg-[color:var(--success)]/5"
          : "border-error/25 bg-error/5",
      )}
    >
      <h4
        className={cn(
          "mb-2 flex items-center gap-1.5 text-xs font-semibold",
          positive ? "text-[color:var(--success)]" : "text-error",
        )}
      >
        {positive ? <Check className="size-3.5" /> : <X className="size-3.5" />}
        {label}
      </h4>
      <div className="flex flex-col gap-2">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <Input
              value={item}
              onChange={(e) => update(i, e.target.value)}
              className="h-8 text-xs"
            />
            <button
              type="button"
              onClick={() => remove(i)}
              className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-error"
              aria-label="Remove"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1 self-start text-xs font-medium text-primary hover:underline"
        >
          <Plus className="size-3.5" />
          Add item
        </button>
      </div>
    </div>
  );
}

function VariantsEditor({
  variants,
  onChange,
}: {
  variants: VariantDef[];
  onChange: (variants: VariantDef[]) => void;
}) {
  const update = (i: number, patch: Partial<VariantDef>) => {
    const next = [...variants];
    next[i] = { ...next[i], ...patch };
    onChange(next);
  };
  const remove = (i: number) => onChange(variants.filter((_, idx) => idx !== i));
  const add = () => onChange([...variants, { name: "", description: "" }]);

  return (
    <Field label="Variants">
      <div className="flex flex-col gap-2">
        {variants.map((v, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <Input
              value={v.name}
              onChange={(e) => update(i, { name: e.target.value })}
              placeholder="name"
              className="h-8 w-40 text-xs"
            />
            <Input
              value={v.description}
              onChange={(e) => update(i, { description: e.target.value })}
              placeholder="description"
              className="h-8 flex-1 text-xs"
            />
            <button
              type="button"
              onClick={() => remove(i)}
              className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-error"
              aria-label="Remove variant"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1 self-start text-xs font-medium text-primary hover:underline"
        >
          <Plus className="size-3.5" />
          Add variant
        </button>
      </div>
    </Field>
  );
}

function PropsEditor({
  props,
  onChange,
}: {
  props: PropDef[];
  onChange: (props: PropDef[]) => void;
}) {
  const update = (i: number, patch: Partial<PropDef>) => {
    const next = [...props];
    next[i] = { ...next[i], ...patch };
    onChange(next);
  };
  const remove = (i: number) => onChange(props.filter((_, idx) => idx !== i));
  const add = () =>
    onChange([
      ...props,
      { name: "", type: "", default: "", required: false, description: "" },
    ]);

  return (
    <Field label="Props">
      <div className="flex flex-col gap-2">
        {props.map((p, i) => (
          <div
            key={i}
            className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-background/30 p-2"
          >
            <Input
              value={p.name}
              onChange={(e) => update(i, { name: e.target.value })}
              placeholder="prop"
              className="h-8 w-32 font-mono text-xs"
            />
            <Input
              value={p.type}
              onChange={(e) => update(i, { type: e.target.value })}
              placeholder="type"
              className="h-8 w-32 font-mono text-xs"
            />
            <Input
              value={p.default ?? ""}
              onChange={(e) => update(i, { default: e.target.value })}
              placeholder="default"
              className="h-8 w-24 font-mono text-xs"
            />
            <label className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={p.required}
                onChange={(e) => update(i, { required: e.target.checked })}
                className="size-3.5 accent-[color:var(--primary)]"
              />
              required
            </label>
            <button
              type="button"
              onClick={() => remove(i)}
              className="ml-auto shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-error"
              aria-label="Remove prop"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1 self-start text-xs font-medium text-primary hover:underline"
        >
          <Plus className="size-3.5" />
          Add prop
        </button>
      </div>
    </Field>
  );
}

function GuideList({
  title,
  items,
  positive,
}: {
  title: string;
  items: string[];
  positive?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border p-3.5",
        positive
          ? "border-[color:var(--success)]/25 bg-[color:var(--success)]/5"
          : "border-error/25 bg-error/5",
      )}
    >
      <h4
        className={cn(
          "mb-2 flex items-center gap-1.5 text-xs font-semibold",
          positive ? "text-[color:var(--success)]" : "text-error",
        )}
      >
        {positive ? <Check className="size-3.5" /> : <X className="size-3.5" />}
        {title}
      </h4>
      <ul className="flex flex-col gap-1.5">
        {items.map((item, i) => (
          <li key={i} className="text-xs text-foreground/80">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
