// Local, deterministic DTCG token generator.
// Mirrors the DS_GENERATOR_SYSTEM contract so the app produces a real,
// production-shaped design system even without an ANTHROPIC_API_KEY.

import {
  contrastRatio,
  deriveAccent,
  generateScale,
  hexToHsl,
  hslToHex,
  readableOn,
  SCALE_STEPS,
} from "./color";
import type { Brief, DesignTokens, DTCGToken, Tone, TokenGroup } from "./types";

const color = (v: string, d: string): DTCGToken => ({
  $value: v,
  $type: "color",
  $description: d,
});
const dim = (v: string, d: string): DTCGToken => ({
  $value: v,
  $type: "dimension",
  $description: d,
});
const num = (v: number, d: string): DTCGToken => ({
  $value: v,
  $type: "number",
  $description: d,
});

interface ToneProfile {
  satCurve: number;
  neutralChroma: boolean;
  baseRadius: number; // px for radius "md"
  typeRatio: number;
}

const TONE: Record<Tone, ToneProfile> = {
  minimal: { satCurve: 0.78, neutralChroma: true, baseRadius: 6, typeRatio: 1.25 },
  bold: { satCurve: 1.18, neutralChroma: false, baseRadius: 8, typeRatio: 1.333 },
  playful: { satCurve: 1.25, neutralChroma: false, baseRadius: 16, typeRatio: 1.25 },
  corporate: { satCurve: 0.9, neutralChroma: true, baseRadius: 4, typeRatio: 1.25 },
  friendly: { satCurve: 1.05, neutralChroma: false, baseRadius: 12, typeRatio: 1.25 },
};

function scaleToGroup(
  prefix: string,
  scale: Record<number, string>,
  label: string,
): TokenGroup {
  const group: TokenGroup = {};
  for (const step of SCALE_STEPS) {
    group[`${prefix}-${step}`] = color(
      scale[step],
      `${label} ${step}`,
    );
  }
  return group;
}

const FONT_STACKS: Record<string, string> = {
  sans: "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "'Source Serif 4', Georgia, Cambria, 'Times New Roman', serif",
  mono: "'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, monospace",
};

function pickFonts(brief: Brief): { heading: string; body: string; mono: string } {
  const pref = brief.fontPreference ?? "auto";
  const mono = FONT_STACKS.mono;
  if (pref === "serif") return { heading: FONT_STACKS.serif, body: FONT_STACKS.sans, mono };
  if (pref === "mono") return { heading: FONT_STACKS.mono, body: FONT_STACKS.mono, mono };
  if (pref === "sans") return { heading: FONT_STACKS.sans, body: FONT_STACKS.sans, mono };
  // auto: tone-aware
  if (brief.tone === "corporate") return { heading: FONT_STACKS.serif, body: FONT_STACKS.sans, mono };
  return { heading: FONT_STACKS.sans, body: FONT_STACKS.sans, mono };
}

function typeScale(base: number, ratio: number): Record<string, number> {
  // base = 16px → rem values, harmonious modular scale.
  const steps = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl", "5xl"];
  const baseIndex = 2; // "base"
  const out: Record<string, number> = {};
  steps.forEach((name, i) => {
    const px = base * Math.pow(ratio, i - baseIndex);
    out[name] = Math.round((px / 16) * 1000) / 1000;
  });
  return out;
}

export function generateDesignSystemLocal(brief: Brief): DesignTokens {
  const profile = TONE[brief.tone] ?? TONE.minimal;
  const primary = brief.colors.primary || "#3525CD";
  const accent = brief.colors.accent || deriveAccent(primary);
  const secondary = brief.colors.secondary || primary;

  const primaryScale = generateScale(primary, { satCurve: profile.satCurve });
  const accentScale = generateScale(accent, { satCurve: profile.satCurve });

  // Neutral scale tinted slightly by the brand hue for cohesion.
  const baseHsl = hexToHsl(primary);
  const neutralSeed = hslToHex({ h: baseHsl.h, s: 12, l: 50 });
  const neutralScale = generateScale(neutralSeed, {
    neutral: profile.neutralChroma,
    satCurve: 1,
  });

  // Status hues are fixed but tone-saturated for harmony.
  const success = generateScale("#22C55E", { satCurve: profile.satCurve });
  const warning = generateScale("#F59E0B", { satCurve: profile.satCurve });
  const error = generateScale("#EF4444", { satCurve: profile.satCurve });
  const info = generateScale("#3B82F6", { satCurve: profile.satCurve });

  const onPrimary = readableOn(primaryScale[500]);

  const fonts = pickFonts(brief);
  const sizes = typeScale(16, profile.typeRatio);

  const radius = profile.baseRadius;

  const tokens: DesignTokens = {
    color: {
      primitive: {
        ...scaleToGroup("brand", primaryScale, "Primary brand"),
        ...scaleToGroup("accent", accentScale, "Accent"),
        ...scaleToGroup("neutral", neutralScale, "Neutral gray"),
      },
      semantic: {
        background: {
          "bg-base": color(neutralScale[50], "Page background"),
          "bg-subtle": color(neutralScale[100], "Subtle surface"),
          "bg-muted": color(neutralScale[200], "Muted surface / hover"),
          "bg-inverse": color(neutralScale[900], "Inverse surface"),
        },
        foreground: {
          "fg-default": color(neutralScale[900], "Primary text"),
          "fg-muted": color(neutralScale[600], "Secondary text"),
          "fg-subtle": color(neutralScale[400], "Tertiary / placeholder text"),
          "fg-on-brand": color(onPrimary, "Text on brand surfaces"),
          "fg-inverse": color(neutralScale[50], "Text on inverse surfaces"),
        },
        border: {
          "border-default": color(neutralScale[200], "Default border"),
          "border-strong": color(neutralScale[300], "Strong / focused border"),
          "border-brand": color(primaryScale[500], "Brand border"),
        },
        brand: {
          "brand-default": color(primaryScale[500], "Brand primary"),
          "brand-hover": color(primaryScale[600], "Brand primary hover"),
          "brand-active": color(primaryScale[700], "Brand primary active"),
          "brand-subtle": color(primaryScale[100], "Brand tinted surface"),
          "accent-default": color(accentScale[500], "Accent"),
          "secondary-default": color(
            generateScale(secondary, { satCurve: profile.satCurve })[500],
            "Secondary brand",
          ),
        },
        status: {
          "success-default": color(success[500], "Success"),
          "success-subtle": color(success[100], "Success surface"),
          "warning-default": color(warning[500], "Warning"),
          "warning-subtle": color(warning[100], "Warning surface"),
          "error-default": color(error[500], "Error / destructive"),
          "error-subtle": color(error[100], "Error surface"),
          "info-default": color(info[500], "Informational"),
          "info-subtle": color(info[100], "Info surface"),
        },
      },
      component: {
        button: {
          "button-primary-bg": color(primaryScale[500], "Primary button background"),
          "button-primary-fg": color(onPrimary, "Primary button label"),
          "button-primary-hover": color(primaryScale[600], "Primary button hover"),
          "button-secondary-bg": color(neutralScale[100], "Secondary button background"),
          "button-secondary-fg": color(neutralScale[900], "Secondary button label"),
          "button-ghost-fg": color(primaryScale[600], "Ghost button label"),
          "button-destructive-bg": color(error[500], "Destructive button background"),
        },
        input: {
          "input-bg": color(neutralScale[50], "Input background"),
          "input-border": color(neutralScale[300], "Input border"),
          "input-fg": color(neutralScale[900], "Input text"),
          "input-placeholder": color(neutralScale[400], "Input placeholder"),
          "input-focus-ring": color(primaryScale[500], "Input focus ring"),
        },
        card: {
          "card-bg": color(neutralScale[50], "Card background"),
          "card-border": color(neutralScale[200], "Card border"),
          "card-fg": color(neutralScale[900], "Card text"),
        },
        badge: {
          "badge-bg": color(primaryScale[100], "Badge background"),
          "badge-fg": color(primaryScale[700], "Badge text"),
        },
        alert: {
          "alert-info-bg": color(info[100], "Info alert surface"),
          "alert-info-fg": color(info[700], "Info alert text"),
          "alert-success-bg": color(success[100], "Success alert surface"),
          "alert-success-fg": color(success[700], "Success alert text"),
          "alert-warning-bg": color(warning[100], "Warning alert surface"),
          "alert-warning-fg": color(warning[700], "Warning alert text"),
          "alert-error-bg": color(error[100], "Error alert surface"),
          "alert-error-fg": color(error[700], "Error alert text"),
        },
        tooltip: {
          "tooltip-bg": color(neutralScale[900], "Tooltip background"),
          "tooltip-fg": color(neutralScale[50], "Tooltip text"),
        },
        switch: {
          "switch-off-bg": color(neutralScale[300], "Switch track (off)"),
          "switch-on-bg": color(primaryScale[500], "Switch track (on)"),
          "switch-thumb": color(neutralScale[50], "Switch thumb"),
        },
        tabs: {
          "tabs-fg": color(neutralScale[600], "Inactive tab label"),
          "tabs-fg-active": color(primaryScale[600], "Active tab label"),
          "tabs-indicator": color(primaryScale[500], "Active tab indicator"),
          "tabs-border": color(neutralScale[200], "Tab list border"),
        },
      },
    },
    typography: {
      fontFamily: {
        heading: { $value: fonts.heading, $type: "fontFamily", $description: "Headings & display" },
        body: { $value: fonts.body, $type: "fontFamily", $description: "Body & UI text" },
        mono: { $value: fonts.mono, $type: "fontFamily", $description: "Code & numeric data" },
      },
      fontSize: Object.fromEntries(
        Object.entries(sizes).map(([k, v]) => [
          k,
          dim(`${v}rem`, `Font size ${k} (${Math.round(v * 16)}px)`),
        ]),
      ),
      fontWeight: {
        normal: { $value: 400, $type: "fontWeight", $description: "Body weight" },
        medium: { $value: 500, $type: "fontWeight", $description: "Emphasis" },
        semibold: { $value: 600, $type: "fontWeight", $description: "Subheadings / UI" },
        bold: { $value: 700, $type: "fontWeight", $description: "Headings" },
      },
      lineHeight: {
        tight: num(1.15, "Display & headings"),
        snug: num(1.35, "Subheadings"),
        normal: num(1.55, "Body copy"),
        relaxed: num(1.7, "Long-form reading"),
      },
      letterSpacing: {
        tight: dim("-0.02em", "Large headings"),
        normal: dim("0em", "Default"),
        wide: dim("0.04em", "All-caps labels"),
      },
    },
    spacing: buildSpacing(),
    borderRadius: {
      none: dim("0px", "Square"),
      sm: dim(`${Math.max(2, radius - 4)}px`, "Small radius"),
      md: dim(`${radius}px`, "Default radius"),
      lg: dim(`${radius + 4}px`, "Large radius"),
      xl: dim(`${radius + 12}px`, "Extra large radius"),
      full: dim("9999px", "Pills & avatars"),
    },
    shadow: {
      sm: { $value: "0 1px 2px rgba(16,24,40,0.06)", $type: "string", $description: "Subtle elevation" },
      md: { $value: "0 4px 12px rgba(16,24,40,0.10)", $type: "string", $description: "Cards & dropdowns" },
      lg: { $value: "0 12px 28px rgba(16,24,40,0.14)", $type: "string", $description: "Popovers & modals" },
      xl: { $value: "0 24px 48px rgba(16,24,40,0.18)", $type: "string", $description: "Dialogs" },
      "2xl": { $value: "0 32px 64px rgba(16,24,40,0.24)", $type: "string", $description: "Hero / spotlight" },
    },
    zIndex: {
      base: num(0, "Default stacking"),
      dropdown: num(1000, "Dropdowns"),
      sticky: num(1100, "Sticky headers"),
      overlay: num(1200, "Overlays / scrims"),
      modal: num(1300, "Modals"),
      toast: num(1400, "Toasts"),
    },
    borderWidth: {
      none: dim("0px", "No border"),
      thin: dim("1px", "Default hairline border"),
      thick: dim("2px", "Emphasis / focus border"),
      thicker: dim("4px", "Heavy accent border"),
    },
    opacity: {
      disabled: num(0.5, "Disabled controls"),
      muted: num(0.7, "De-emphasized content"),
      overlay: num(0.08, "Hover / pressed overlays"),
      backdrop: num(0.6, "Modal scrim"),
    },
    breakpoint: {
      sm: dim("640px", "Small screens"),
      md: dim("768px", "Tablets"),
      lg: dim("1024px", "Laptops"),
      xl: dim("1280px", "Desktops"),
      "2xl": dim("1536px", "Large desktops"),
    },
    duration: {
      instant: dim("100ms", "Micro-interactions"),
      fast: dim("150ms", "Hover / small transitions"),
      base: dim("250ms", "Default transition"),
      slow: dim("400ms", "Entrances / overlays"),
    },
    easing: {
      standard: { $value: "cubic-bezier(0.2, 0, 0, 1)", $type: "string", $description: "Standard easing" },
      in: { $value: "cubic-bezier(0.4, 0, 1, 1)", $type: "string", $description: "Accelerate (exit)" },
      out: { $value: "cubic-bezier(0, 0, 0.2, 1)", $type: "string", $description: "Decelerate (enter)" },
    },
  };

  return tokens;
}

function buildSpacing(): TokenGroup {
  // 4px base grid.
  const steps = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96];
  const out: TokenGroup = {};
  for (const s of steps) {
    out[String(s)] = dim(`${s * 4}px`, `${s * 4}px on the 4px grid`);
  }
  return out;
}

/** Quick AA audit used by the preview to surface contrast quality. */
export function auditContrast(tokens: DesignTokens) {
  const bg = String(tokens.color.semantic.background["bg-base"].$value);
  const fg = String(tokens.color.semantic.foreground["fg-default"].$value);
  const brand = String(tokens.color.semantic.brand["brand-default"].$value);
  const onBrand = String(tokens.color.semantic.foreground["fg-on-brand"].$value);
  return {
    text: contrastRatio(bg, fg),
    brand: contrastRatio(brand, onBrand),
  };
}
