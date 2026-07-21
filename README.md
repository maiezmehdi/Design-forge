# DesignForge

**AI-native design system generator.** Turn a brand brief into a complete,
documented, token-driven design system — then sync it bidirectionally with
Figma. From zero to a documented design system in under 10 minutes.

Built with **Next.js 16 (App Router)**, **Tailwind CSS v4**, shadcn-style UI,
the **Claude API** (`claude-sonnet-4-6`), **Supabase**, and the **Figma
Variables API**, with **DTCG** (W3C) as the canonical token format.

## Highlights

- **Brief → system in seconds.** A 3-step wizard (brand basics, colors, tone)
  feeds a streaming generator. Real progress is streamed over SSE — color,
  typography, spacing, components — no fake loaders.
- **Real DTCG tokens.** Full 50–950 color scales, semantic + component tokens,
  a harmonious modular type scale, 4px spacing grid, radii, elevation, z-index.
  Tone-aware (minimal / bold / playful / corporate / friendly).
- **WCAG-aware.** Contrast is computed and surfaced (AA / AAA badges) in the
  live preview.
- **Token editor.** Two-panel tree navigator + inline editing with auto-save
  and immutable updates.
- **AI component docs.** Per-component documentation with do/don't lists, props
  tables, variants, accessibility notes, and code examples.
- **Figma sync.** DTCG → Figma Variables (Primitives / Semantics / Components,
  Light + Dark modes), with a status-first sync panel.
- **Export.** CSS custom properties, DTCG JSON, and a Tailwind theme.

## Works with zero configuration

Every external dependency degrades gracefully so you can run the whole product
immediately:

| Integration | Configured | Not configured |
| --- | --- | --- |
| AI (`GEMINI_API_KEY` or `ANTHROPIC_API_KEY`) | AI generation, docs & file/image recognition | Deterministic **local generator** + local recognition |
| Supabase | Auth + DB | **Local browser storage** (seeded samples) |
| Figma (`FIGMA_API_KEY`) | Real variable push | **Mock mode** (full mapping, counted) |

The AI provider is auto-detected: **Gemini** is used first when a Gemini key
is present (override the model with `GEMINI_MODEL`, default `gemini-2.0-flash`),
otherwise **Claude** (`claude-sonnet-4-6`). Gemini's vision powers the
image-upload recognition path.

## Getting started

```bash
npm install
cp .env.example .env.local   # optional — fill in any keys you have
npm run dev                  # http://localhost:3000
```

Add real AI generation by setting `ANTHROPIC_API_KEY`. See `.env.example` for
the full list.

## Deploy

The app is a standard Next.js 16 App Router project and deploys to Vercel with
no configuration:

1. Import the repository in Vercel — the Next.js framework preset is detected
   automatically.
2. Deploy. Because every integration degrades gracefully, the build and runtime
   work with **zero environment variables**.
3. Optionally add any of the keys from `.env.example` (Claude, Supabase, Figma)
   in **Project → Settings → Environment Variables** to enable the live
   integrations, then redeploy.

## Project layout

```
app/
  (auth)/login · (auth)/signup        # mocked auth (Supabase wiring later)
  (dashboard)/                        # sidebar shell
    page.tsx                          # dashboard home
    new/                              # brief → generate → preview → save
    systems/[id]/{tokens,components,figma}
    settings/
  api/{generate,document,figma/{push,pull}}
components/                           # feature components + ui/ primitives
lib/      claude · generator · color · tokens · figma-mcp · supabase · types
hooks/    use-design-system · use-figma-sync
```

## How generation works

1. The brief is POSTed to `/api/generate`.
2. The route streams Server-Sent Events for each phase while generation runs.
3. With a Claude key, `lib/claude.ts` calls `claude-sonnet-4-6` using the
   design-system architect system prompt; otherwise `lib/generator.ts` builds a
   complete DTCG object deterministically (HSL scale ramps, modular type scale,
   tone profiles, contrast-checked foregrounds).
4. The client renders a live token preview; saving stores the system.

## Database schema (Supabase)

The intended schema (design_systems, components, token_versions) with row-level
security lives in `CLAUDE.md`. Until Supabase is configured, systems persist in
local browser storage via `hooks/use-design-system.ts`.

## Scripts

- `npm run dev` — dev server
- `npm run build` — production build
- `npm run start` — serve the build
- `npm run lint` — ESLint

---

Generated tokens follow the [W3C Design Tokens (DTCG)](https://www.designtokens.org/)
format for portability across Style Dictionary, Figma, and other tools.
