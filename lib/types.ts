// All shared TypeScript types for DesignForge.

export type Tone = "minimal" | "bold" | "playful" | "corporate" | "friendly";
export type FontPreference = "sans" | "serif" | "mono" | "auto";

export interface Brief {
  name: string; // Brand/product name
  industry: string; // e.g. "fintech", "healthcare", "saas"
  tone: Tone;
  colors: {
    primary: string; // Hex e.g. "#6C63FF"
    secondary?: string;
    accent?: string;
  };
  fontPreference?: FontPreference;
  darkMode: boolean;
}

export type DTCGType =
  | "color"
  | "dimension"
  | "fontFamily"
  | "fontWeight"
  | "number"
  | "string";

export interface DTCGToken {
  $value: string | number;
  $type: DTCGType;
  $description?: string;
}

export type TokenGroup = Record<string, DTCGToken>;

export interface DesignTokens {
  // DTCG W3C standard format
  color: {
    primitive: TokenGroup; // Raw color scale 50-950
    semantic: {
      background: TokenGroup;
      foreground: TokenGroup;
      border: TokenGroup;
      brand: TokenGroup;
      status: TokenGroup; // success, error, warning, info
    };
    component: {
      button: TokenGroup;
      input: TokenGroup;
      card: TokenGroup;
      badge: TokenGroup;
      // Additional component color sets (optional for back-compat).
      alert?: TokenGroup;
      tooltip?: TokenGroup;
      switch?: TokenGroup;
      tabs?: TokenGroup;
    };
  };
  typography: {
    fontFamily: TokenGroup;
    fontSize: TokenGroup; // xs through 5xl
    fontWeight: TokenGroup;
    lineHeight: TokenGroup;
    letterSpacing: TokenGroup;
  };
  spacing: TokenGroup; // 0 through 96 (4px base)
  borderRadius: TokenGroup; // none through full
  shadow: TokenGroup; // sm through 2xl
  zIndex: TokenGroup;
  // Additional token families (optional for back-compat with saved systems).
  borderWidth?: TokenGroup;
  opacity?: TokenGroup;
  breakpoint?: TokenGroup;
  duration?: TokenGroup; // motion durations
  easing?: TokenGroup; // motion easing curves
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
  codeExample: string; // React JSX example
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
  preview?: string; // CSS class or token reference
}

export interface FigmaSyncStatus {
  connected: boolean;
  fileId?: string;
  fileName?: string;
  lastSync?: string;
  pendingChanges: number;
  error?: string;
}

export interface DesignSystem {
  id: string;
  name: string;
  industry?: string;
  brief: Brief;
  tokens: DesignTokens;
  docs?: Record<string, ComponentDoc>; // manually editable component documentation
  notes?: string; // editable handoff overview / guidelines (markdown-ish)
  figma_file_id?: string;
  figma_synced_at?: string;
  created_at: string;
  updated_at: string;
}

export interface TokenVersion {
  id: string;
  design_system_id: string;
  tokens: DesignTokens;
  changelog?: string;
  version: number;
  created_at: string;
}

export type ChangeType = "added" | "modified" | "removed";

export interface TokenChange {
  type: ChangeType;
  token: string;
  description: string;
}

// Streaming protocol between /api/generate and the client.
export type GenerationPhase =
  | "color"
  | "typography"
  | "spacing"
  | "components"
  | "done"
  | "error";

export interface GenerationEvent {
  phase: GenerationPhase;
  label: string;
  progress: number; // 0..1
  message?: string;
  tokens?: DesignTokens; // present on "done"
}
