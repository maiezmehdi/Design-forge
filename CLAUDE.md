# DesignForge — Claude Code Master Brief

## What we're building

**DesignForge** is an AI-native design system generator. It takes a brand brief (name, industry, colors, tone) and outputs a complete, documented design system — then syncs it bidirectionally with Figma via MCP.

**Core promise:** From zero to a documented design system in under 10 minutes.

**Tech stack:**
- Next.js 15 (App Router)
- shadcn/ui (component library)
- Tailwind CSS v4
- Claude API (claude-sonnet-4-6) — AI core
- Supabase — auth + database + storage
- Figma MCP Server — bidirectional Figma sync
- DTCG JSON — W3C standard token format

---

## Project structure

```
designforge/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx              # Sidebar + header shell
│   │   ├── page.tsx                # Dashboard home
│   │   ├── new/page.tsx            # Brief input → generate
│   │   ├── systems/[id]/
│   │   │   ├── page.tsx            # DS overview
│   │   │   ├── tokens/page.tsx     # Token editor
│   │   │   ├── components/page.tsx # Component docs
│   │   │   └── figma/page.tsx      # Figma sync status
│   │   └── settings/page.tsx
│   └── api/
│       ├── generate/route.ts       # Claude API — DS generation
│       ├── document/route.ts       # Claude API — component docs
│       └── figma/
│           ├── push/route.ts       # Push tokens to Figma
│           └── pull/route.ts       # Pull components from Figma
├── components/
│   ├── ui/                         # shadcn/ui components (auto-managed)
│   ├── brief-form.tsx              # Step-by-step brief input
│   ├── token-preview.tsx           # Live token visualization
│   ├── token-editor.tsx            # Inline token editing
│   ├── component-doc-card.tsx      # Single component documentation
│   ├── figma-sync-panel.tsx        # Figma connection + sync UI
│   ├── ds-sidebar.tsx              # Design system navigation
│   └── generation-stream.tsx       # Streaming AI generation UI
├── lib/
│   ├── claude.ts                   # Claude API client + prompts
│   ├── supabase.ts                 # Supabase client (server + client)
│   ├── figma-mcp.ts                # Figma MCP integration
│   ├── tokens.ts                   # Token utilities + DTCG helpers
│   └── types.ts                    # All TypeScript types
├── hooks/
│   ├── use-design-system.ts        # DS state management
│   └── use-figma-sync.ts           # Figma sync state
└── CLAUDE.md                       # This file
```

---

## Database schema (Supabase)

```sql
-- Users handled by Supabase Auth

create table design_systems (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  name text not null,
  industry text,
  brief jsonb not null,           -- Raw brief input
  tokens jsonb not null,          -- Full DTCG token object
  figma_file_id text,             -- Connected Figma file
  figma_synced_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table components (
  id uuid primary key default gen_random_uuid(),
  design_system_id uuid references design_systems not null,
  name text not null,             -- e.g. "Button"
  figma_node_id text,             -- Figma node reference
  documentation jsonb,            -- Claude-generated docs
  variants jsonb,                 -- List of variants
  created_at timestamptz default now()
);

create table token_versions (
  id uuid primary key default gen_random_uuid(),
  design_system_id uuid references design_systems not null,
  tokens jsonb not null,
  changelog text,                 -- Claude-generated changelog
  version integer not null,
  created_at timestamptz default now()
);

-- RLS
alter table design_systems enable row level security;
alter table components enable row level security;
alter table token_versions enable row level security;

create policy "Users own their design systems"
  on design_systems for all using (auth.uid() = user_id);

create policy "Components belong to user DS"
  on components for all using (
    design_system_id in (
      select id from design_systems where user_id = auth.uid()
    )
  );

create policy "Versions belong to user DS"
  on token_versions for all using (
    design_system_id in (
      select id from design_systems where user_id = auth.uid()
    )
  );
```

---

## TypeScript types (`lib/types.ts`)

```typescript
export interface Brief {
  name: string;                   // Brand/product name
  industry: string;               // e.g. "fintech", "healthcare", "saas"
  tone: "minimal" | "bold" | "playful" | "corporate" | "friendly";
  colors: {
    primary: string;              // Hex e.g. "#6C63FF"
    secondary?: string;
    accent?: string;
  };
  fontPreference?: "sans" | "serif" | "mono" | "auto";
  darkMode: boolean;
}

export interface DesignTokens {
  // DTCG W3C standard format
  color: {
    primitive: Record<string, DTCGToken>;   // Raw color scale 50-950
    semantic: {
      background: Record<string, DTCGToken>;
      foreground: Record<string, DTCGToken>;
      border: Record<string, DTCGToken>;
      brand: Record<string, DTCGToken>;
      status: Record<string, DTCGToken>;    // success, error, warning, info
    };
    component: {
      button: Record<string, DTCGToken>;
      input: Record<string, DTCGToken>;
      card: Record<string, DTCGToken>;
      badge: Record<string, DTCGToken>;
    };
  };
  typography: {
    fontFamily: Record<string, DTCGToken>;
    fontSize: Record<string, DTCGToken>;    // xs through 5xl
    fontWeight: Record<string, DTCGToken>;
    lineHeight: Record<string, DTCGToken>;
    letterSpacing: Record<string, DTCGToken>;
  };
  spacing: Record<string, DTCGToken>;       // 0 through 96 (4px base)
  borderRadius: Record<string, DTCGToken>;  // none through full
  shadow: Record<string, DTCGToken>;        // sm through 2xl
  zIndex: Record<string, DTCGToken>;
}

export interface DTCGToken {
  $value: string | number;
  $type: "color" | "dimension" | "fontFamily" | "fontWeight" | "number" | "string";
  $description?: string;
}

export interface ComponentDoc {
  name: string;
  description: string;
  usage: string;
  dos: string[];
  donts: string[];
  props: PropDef[];
  variants: VariantDef[];
  accessibility: string;
  codeExample: string;            // React JSX example
}

export interface PropDef {
  name: string;
  type: string;
  default?: string;
  required: boolean;
  description: string;
}

export interface VariantDef {
  name: string;
  description: string;
  preview?: string;               // CSS class or token reference
}

export interface FigmaSyncStatus {
  connected: boolean;
  fileId?: string;
  fileName?: string;
  lastSync?: Date;
  pendingChanges: number;
  error?: string;
}
```

---

## Claude API prompts (`lib/claude.ts`)

### System prompt — Design System Generator

```typescript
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
- Match the tone: minimal = more neutral grays, less saturated; bold = strong contrast, vivid accent; playful = warm, saturated, rounded feel.`

export const COMPONENT_DOC_SYSTEM = `You are a senior technical writer specializing in design system documentation. You write clear, precise, and actionable documentation for UI components.

Your job: given a component name and its design tokens, generate complete documentation.

Rules:
- Output ONLY valid JSON matching the ComponentDoc interface. No prose, no markdown wrappers.
- Do/Don't lists must be specific and actionable (not generic like "use it consistently").
- Code examples must use React with TypeScript and the component's actual props.
- Accessibility section must reference specific WCAG criteria (e.g., "WCAG 2.1 AA 1.4.3").
- Props table must be exhaustive including HTML native props when relevant.
- Tone: professional, direct, never marketing-speak.`

export const CHANGELOG_SYSTEM = `You are a precise technical writer. Given two versions of a design token object, generate a concise changelog in plain English. 
Output format: JSON array of change objects with fields: type ("added"|"modified"|"removed"), token (token path), description (what changed and why it matters).
Be specific: include old and new values for modifications.`
```

### Generation function

```typescript
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function generateDesignSystem(brief: Brief): Promise<DesignTokens> {
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8000,
    system: DS_GENERATOR_SYSTEM,
    messages: [
      {
        role: "user",
        content: `Generate a complete design token system for this brand:

Name: ${brief.name}
Industry: ${brief.industry}
Tone: ${brief.tone}
Primary color: ${brief.colors.primary}
${brief.colors.secondary ? `Secondary color: ${brief.colors.secondary}` : ""}
${brief.colors.accent ? `Accent color: ${brief.colors.accent}` : ""}
Font preference: ${brief.fontPreference || "auto"}
Dark mode support: ${brief.darkMode}

Return the complete DTCG token object. Start directly with the JSON object.`,
      },
    ],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "";
  return JSON.parse(text) as DesignTokens;
}

export async function generateComponentDoc(
  componentName: string,
  tokens: DesignTokens,
  figmaContext?: string
): Promise<ComponentDoc> {
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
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

  const text = response.content[0].type === "text" ? response.content[0].text : "";
  return JSON.parse(text) as ComponentDoc;
}
```

---

## Figma MCP integration (`lib/figma-mcp.ts`)

```typescript
// Uses Figma's official MCP Server
// Setup: npx figma-developer-mcp --figma-api-key=YOUR_KEY

export async function pushTokensToFigma(
  fileId: string,
  tokens: DesignTokens
): Promise<void> {
  // Convert DTCG tokens to Figma variables format
  const figmaVariables = dtcgToFigmaVariables(tokens);
  
  // Push via Figma REST API (variables endpoint)
  const response = await fetch(
    `https://api.figma.com/v1/files/${fileId}/variables`,
    {
      method: "POST",
      headers: {
        "X-Figma-Token": process.env.FIGMA_API_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        variableCollections: figmaVariables.collections,
        variables: figmaVariables.variables,
        variableModes: figmaVariables.modes,
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Figma API error: ${response.statusText}`);
  }
}

export function dtcgToFigmaVariables(tokens: DesignTokens) {
  // Transform DTCG format → Figma Variables API format
  // Collections: Primitives, Semantics, Components
  // Modes: Light, Dark
  const collections: any[] = [];
  const variables: any[] = [];
  const modes: any[] = [];

  // Color primitives → Figma collection "Primitives"
  Object.entries(tokens.color.primitive).forEach(([name, token]) => {
    variables.push({
      name: `color/primitive/${name}`,
      resolvedType: "COLOR",
      valuesByMode: {
        light: hexToFigmaColor(token.$value as string),
      },
    });
  });

  // Semantic tokens → Figma collection "Semantics"
  // ... (full mapping logic)

  return { collections, variables, modes };
}

function hexToFigmaColor(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return { r, g, b, a: 1 };
}
```

---

## Token export utilities (`lib/tokens.ts`)

```typescript
// Export tokens as CSS custom properties
export function tokensToCSSVariables(tokens: DesignTokens): string {
  const lines: string[] = [":root {"];
  
  function flatten(obj: any, prefix = ""): void {
    for (const [key, value] of Object.entries(obj)) {
      if (value && typeof value === "object" && "$value" in value) {
        const varName = `--${prefix}${key}`.replace(/\//g, "-").toLowerCase();
        lines.push(`  ${varName}: ${(value as DTCGToken).$value};`);
      } else if (typeof value === "object") {
        flatten(value, `${prefix}${key}-`);
      }
    }
  }
  
  flatten(tokens);
  lines.push("}");
  return lines.join("\n");
}

// Export as DTCG JSON (W3C standard)
export function tokensToDTCG(tokens: DesignTokens): string {
  return JSON.stringify(tokens, null, 2);
}

// Export as Style Dictionary config
export function tokensToStyleDictionary(tokens: DesignTokens): object {
  return {
    source: ["tokens/**/*.json"],
    platforms: {
      css: {
        transformGroup: "css",
        buildPath: "build/css/",
        files: [{ destination: "variables.css", format: "css/variables" }],
      },
      ios: {
        transformGroup: "ios-swift",
        buildPath: "build/ios/",
        files: [{ destination: "StyleDictionary.swift", format: "ios-swift/class.swift" }],
      },
      android: {
        transformGroup: "android",
        buildPath: "build/android/",
        files: [{ destination: "colors.xml", format: "android/colors" }],
      },
    },
  };
}
```

---

## UI/UX guidelines

### Visual design system for the app itself

The app uses a dark-first aesthetic that reflects a professional design tool:

```
Background:     #09090B (zinc-950)
Surface:        #18181B (zinc-900)
Card:           #27272A (zinc-800)
Border:         #3F3F46 (zinc-700)
Text primary:   #FAFAFA (zinc-50)
Text secondary: #A1A1AA (zinc-400)
Accent:         #6C63FF (violet-500 custom)
Success:        #22D1A0
Warning:        #F97316
Error:          #EF4444
```

### shadcn/ui configuration

```typescript
// components.json
{
  "style": "default",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.ts",
    "css": "app/globals.css",
    "baseColor": "zinc",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils"
  }
}
```

### Key UI patterns

**Brief form** — Multi-step wizard (3 steps max). Step 1: Brand basics. Step 2: Color picker (3 swatches + hex input). Step 3: Tone selector (5 cards with visual preview). No more than 5 inputs total. Keep it fast.

**Token editor** — Two-panel layout. Left: token tree navigator (collapsible categories). Right: token detail editor with live preview swatch. Changes auto-save with 500ms debounce.

**Generation state** — Full-screen overlay with streaming progress. Show token categories as they're generated (Colors → Typography → Spacing → Components). Use real progress, not fake progress bar.

**Figma sync panel** — Status-first design. Big status indicator (connected/disconnected). Last sync timestamp. One-click push button with confirmation. Show diff count before pushing ("12 tokens changed").

---

## Environment variables

```bash
# .env.local
ANTHROPIC_API_KEY=sk-ant-...
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
FIGMA_API_KEY=figd_...
FIGMA_CLIENT_ID=...              # For OAuth flow
FIGMA_CLIENT_SECRET=...
NEXTAUTH_SECRET=...
NEXTAUTH_URL=http://localhost:3000
```

---

## shadcn/ui components to install

Run these after `npx shadcn@latest init`:

```bash
npx shadcn@latest add button card input label select separator sheet sidebar skeleton tabs textarea toast tooltip badge dialog drawer progress command popover
```

---

## Session 1 objectives (what to build first)

1. **Project init** — `npx create-next-app@latest designforge --typescript --tailwind --app` then shadcn init
2. **Supabase setup** — Create project, run schema SQL, setup client
3. **App shell** — Dashboard layout with sidebar (`ds-sidebar.tsx`), dark theme applied
4. **Brief form** (`/new`) — 3-step wizard, fully functional, stores brief in state
5. **Generate API route** (`/api/generate`) — Calls Claude with the DS_GENERATOR_SYSTEM prompt, returns tokens JSON
6. **Token preview** — Render generated tokens as a visual color palette + type scale on success

**Definition of done for session 1:** User can fill in a brief, hit Generate, and see a visual preview of their design system tokens in under 30 seconds.

---

## Key constraints

- **No "fake" loading** — always show real streaming progress from Claude API
- **Mobile-aware** — dashboard sidebar collapses on mobile (shadcn Sheet)
- **Error states** — every API call has explicit error handling with user-facing messages
- **Type safety** — strict TypeScript, no `any` except in Figma API mapping layer
- **Token immutability** — never mutate tokens in place, always create new version objects
- **Supabase RLS always on** — never bypass row-level security
- **Figma API rate limits** — queue pushes, max 1 request per 2 seconds

---

## What NOT to build in session 1

- Figma OAuth flow (mock with API key env var for now)
- Documentation site export (V2)
- Token version history UI (V2)
- Team/collaboration features (V3)
- Payment/billing (post-MVP)
