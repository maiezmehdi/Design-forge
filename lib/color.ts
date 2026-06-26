// Small, dependency-free color toolkit used by the local token generator.

export interface HSL {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) {
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const num = parseInt(h, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

export function hexToHsl(hex: string): HSL {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  const d = max - min;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
    }
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToHex({ h, s, l }: HSL): string {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export const SCALE_STEPS = [
  50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950,
] as const;

// Target lightness per step — a perceptually even ramp from near-white to near-black.
const LIGHTNESS_MAP: Record<number, number> = {
  50: 97,
  100: 94,
  200: 86,
  300: 76,
  400: 64,
  500: 53,
  600: 45,
  700: 37,
  800: 29,
  900: 21,
  950: 13,
};

/**
 * Generate a full 50→950 scale from a base color.
 * `satCurve` lets minimal palettes desaturate the extremes while bold ones
 * keep them vivid.
 */
export function generateScale(
  baseHex: string,
  opts: { satCurve?: number; neutral?: boolean } = {},
): Record<number, string> {
  const base = hexToHsl(baseHex);
  const satCurve = opts.satCurve ?? 1;
  const out: Record<number, string> = {};
  for (const step of SCALE_STEPS) {
    const l = LIGHTNESS_MAP[step];
    // Saturation eases off at the very light/dark ends for a natural ramp.
    const distance = Math.abs(l - 53) / 53; // 0 at mid, ~1 at ends
    let s = base.s * (1 - distance * 0.35) * satCurve;
    if (opts.neutral) s = Math.min(s, 8 + distance * 6);
    out[step] = hslToHex({ h: base.h, s: Math.max(0, Math.min(100, s)), l });
  }
  return out;
}

// Relative luminance (WCAG).
function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const a = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100;
}

/** Pick black or white foreground for best contrast on a background. */
export function readableOn(bg: string): string {
  return contrastRatio(bg, "#ffffff") >= contrastRatio(bg, "#000000")
    ? "#ffffff"
    : "#000000";
}

export function wcagLevel(ratio: number): "AAA" | "AA" | "AA Large" | "Fail" {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA Large";
  return "Fail";
}

/** Rotate hue to derive a harmonious accent when none is supplied. */
export function deriveAccent(baseHex: string, degrees = 150): string {
  const hsl = hexToHsl(baseHex);
  return hslToHex({
    h: (hsl.h + degrees) % 360,
    s: Math.min(100, hsl.s + 6),
    l: Math.min(64, Math.max(48, hsl.l)),
  });
}
