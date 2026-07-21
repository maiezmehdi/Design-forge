// Curated web-font catalog for the type system. Each font maps to a CSS stack
// and can be lazily loaded from Google Fonts so previews render in the real
// typeface. Purely presentational — token values store the CSS stack string.

export type FontCategory = "sans" | "serif" | "mono" | "display";

export interface FontDef {
  name: string;
  category: FontCategory;
  stack: string;
}

const SANS_TAIL = "ui-sans-serif, system-ui, -apple-system, sans-serif";
const SERIF_TAIL = "Georgia, Cambria, 'Times New Roman', serif";
const MONO_TAIL = "ui-monospace, 'SF Mono', Menlo, monospace";

export const FONT_CATALOG: FontDef[] = [
  // Sans
  { name: "Inter", category: "sans", stack: `'Inter', ${SANS_TAIL}` },
  { name: "Geist", category: "sans", stack: `'Geist', ${SANS_TAIL}` },
  { name: "Roboto", category: "sans", stack: `'Roboto', ${SANS_TAIL}` },
  { name: "Poppins", category: "sans", stack: `'Poppins', ${SANS_TAIL}` },
  { name: "Montserrat", category: "sans", stack: `'Montserrat', ${SANS_TAIL}` },
  { name: "Work Sans", category: "sans", stack: `'Work Sans', ${SANS_TAIL}` },
  { name: "DM Sans", category: "sans", stack: `'DM Sans', ${SANS_TAIL}` },
  { name: "Plus Jakarta Sans", category: "sans", stack: `'Plus Jakarta Sans', ${SANS_TAIL}` },
  { name: "Manrope", category: "sans", stack: `'Manrope', ${SANS_TAIL}` },
  { name: "Figtree", category: "sans", stack: `'Figtree', ${SANS_TAIL}` },
  { name: "Space Grotesk", category: "sans", stack: `'Space Grotesk', ${SANS_TAIL}` },
  // Serif
  { name: "Source Serif 4", category: "serif", stack: `'Source Serif 4', ${SERIF_TAIL}` },
  { name: "Playfair Display", category: "serif", stack: `'Playfair Display', ${SERIF_TAIL}` },
  { name: "Lora", category: "serif", stack: `'Lora', ${SERIF_TAIL}` },
  { name: "Merriweather", category: "serif", stack: `'Merriweather', ${SERIF_TAIL}` },
  { name: "Libre Baskerville", category: "serif", stack: `'Libre Baskerville', ${SERIF_TAIL}` },
  { name: "Fraunces", category: "serif", stack: `'Fraunces', ${SERIF_TAIL}` },
  { name: "DM Serif Display", category: "display", stack: `'DM Serif Display', ${SERIF_TAIL}` },
  // Mono
  { name: "JetBrains Mono", category: "mono", stack: `'JetBrains Mono', ${MONO_TAIL}` },
  { name: "Geist Mono", category: "mono", stack: `'Geist Mono', ${MONO_TAIL}` },
  { name: "Fira Code", category: "mono", stack: `'Fira Code', ${MONO_TAIL}` },
  { name: "IBM Plex Mono", category: "mono", stack: `'IBM Plex Mono', ${MONO_TAIL}` },
  { name: "Space Mono", category: "mono", stack: `'Space Mono', ${MONO_TAIL}` },
];

export const FONT_CATEGORIES: { key: FontCategory; label: string }[] = [
  { key: "sans", label: "Sans-serif" },
  { key: "serif", label: "Serif" },
  { key: "display", label: "Display" },
  { key: "mono", label: "Monospace" },
];

/** The leading family name in a CSS stack, unquoted. */
export function primaryFamily(stack: string): string {
  const first = stack.split(",")[0]?.trim() ?? "";
  return first.replace(/^['"]|['"]$/g, "");
}

/** Find a catalog font by its stack (matches on the leading family). */
export function matchFont(stack: string): FontDef | undefined {
  const family = primaryFamily(stack).toLowerCase();
  return FONT_CATALOG.find((f) => f.name.toLowerCase() === family);
}

export function stackFor(name: string): string {
  return FONT_CATALOG.find((f) => f.name === name)?.stack ?? name;
}

// --- Dynamic Google Fonts loading (browser only) ---

const loaded = new Set<string>();

export function loadGoogleFonts(names: string[]): void {
  if (typeof document === "undefined") return;
  const toLoad = names
    .map((n) => primaryFamily(n)) // accept either a name or a full stack
    .filter((n) => n && FONT_CATALOG.some((f) => f.name === n) && !loaded.has(n));
  if (toLoad.length === 0) return;

  for (const name of toLoad) loaded.add(name);

  const families = toLoad
    .map((n) => `family=${n.replace(/ /g, "+")}:wght@400;500;600;700`)
    .join("&");
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
  link.dataset.designforgeFonts = toLoad.join(",");
  document.head.appendChild(link);
}
