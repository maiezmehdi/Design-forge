import type { ComponentDoc } from "./types";

// High-quality local documentation fallbacks for the core components.
// Used when no ANTHROPIC_API_KEY is configured.

const DOCS: Record<string, ComponentDoc> = {
  Button: {
    name: "Button",
    description:
      "A clickable element that triggers an action or navigates the user. The primary means of progressing a task.",
    usage:
      "Use one primary button per view to signal the main action. Pair with secondary or ghost buttons for lower-priority actions.",
    dos: [
      "Lead with a verb in the label (e.g. \"Save changes\", not \"OK\").",
      "Reserve the primary variant for the single most important action on screen.",
      "Keep destructive actions visually distinct using the destructive variant.",
    ],
    donts: [
      "Don't place two primary buttons side by side — it splits user attention.",
      "Don't use a button for navigation that should be a link (breaks open-in-new-tab).",
      "Don't shrink touch targets below 44×44px on mobile.",
    ],
    props: [
      { name: "variant", type: "\"primary\" | \"secondary\" | \"ghost\" | \"destructive\"", default: "\"primary\"", required: false, description: "Visual emphasis of the button." },
      { name: "size", type: "\"sm\" | \"md\" | \"lg\"", default: "\"md\"", required: false, description: "Control height and padding." },
      { name: "disabled", type: "boolean", default: "false", required: false, description: "Prevents interaction and dims the control." },
      { name: "onClick", type: "(e: MouseEvent) => void", required: false, description: "Click handler." },
      { name: "children", type: "ReactNode", required: true, description: "Button label or content." },
    ],
    variants: [
      { name: "Primary", description: "Highest-emphasis action.", preview: "button-primary-bg" },
      { name: "Secondary", description: "Neutral, lower-emphasis action.", preview: "button-secondary-bg" },
      { name: "Ghost", description: "Minimal, used in dense toolbars.", preview: "button-ghost-fg" },
      { name: "Destructive", description: "Irreversible or dangerous actions.", preview: "button-destructive-bg" },
    ],
    accessibility:
      "Renders a native <button> for keyboard and screen-reader support. Focus ring meets WCAG 2.1 AA 2.4.7. Label contrast meets 1.4.3 (≥4.5:1). Disabled state communicated via aria-disabled, not color alone.",
    codeExample: `<Button variant="primary" size="md" onClick={handleSave}>
  Save changes
</Button>`,
  },
  Input: {
    name: "Input",
    description: "A single-line text field for short free-form user input.",
    usage:
      "Always pair with a visible <Label>. Use placeholder text for format hints only, never as the label.",
    dos: [
      "Associate every input with a label via htmlFor/id.",
      "Show validation errors inline, below the field, with an icon and text.",
      "Use the appropriate type/inputMode (email, tel, numeric) for better mobile keyboards.",
    ],
    donts: [
      "Don't rely on placeholder text as the only label — it disappears on focus.",
      "Don't disable paste on password or code fields.",
      "Don't use color alone to indicate an error state.",
    ],
    props: [
      { name: "type", type: "string", default: "\"text\"", required: false, description: "Native input type." },
      { name: "value", type: "string", required: false, description: "Controlled value." },
      { name: "onChange", type: "(e: ChangeEvent) => void", required: false, description: "Change handler." },
      { name: "invalid", type: "boolean", default: "false", required: false, description: "Applies error styling and aria-invalid." },
      { name: "disabled", type: "boolean", default: "false", required: false, description: "Disables the field." },
    ],
    variants: [
      { name: "Default", description: "Resting state.", preview: "input-bg" },
      { name: "Focused", description: "2px brand focus ring.", preview: "input-focus-ring" },
      { name: "Invalid", description: "Error border + message.", preview: "error-default" },
    ],
    accessibility:
      "Uses aria-invalid and aria-describedby to link error messages (WCAG 2.1 AA 3.3.1, 3.3.3). Focus indicator ≥3:1 against adjacent colors (1.4.11).",
    codeExample: `<Label htmlFor="email">Email</Label>
<Input id="email" type="email" inputMode="email" placeholder="you@company.com" />`,
  },
  Card: {
    name: "Card",
    description:
      "A surface that groups related content and actions into a single container.",
    usage:
      "Use cards to chunk scannable content. Keep one clear purpose per card; avoid nesting cards more than one level deep.",
    dos: [
      "Maintain consistent internal padding using spacing tokens.",
      "Give interactive cards a visible hover and focus state.",
      "Keep a clear visual hierarchy: title, body, then actions.",
    ],
    donts: [
      "Don't nest cards within cards — it muddies the elevation model.",
      "Don't make the entire card clickable while also placing buttons inside it.",
      "Don't overload a single card with unrelated actions.",
    ],
    props: [
      { name: "interactive", type: "boolean", default: "false", required: false, description: "Adds hover/focus affordances for clickable cards." },
      { name: "children", type: "ReactNode", required: true, description: "Card content (header, body, footer)." },
    ],
    variants: [
      { name: "Static", description: "Content grouping only.", preview: "card-bg" },
      { name: "Interactive", description: "Clickable with hover elevation.", preview: "card-border" },
    ],
    accessibility:
      "Interactive cards expose a single focusable control and a clear focus ring (WCAG 2.1 AA 2.4.7). Decorative cards are non-focusable.",
    codeExample: `<Card>
  <CardHeader>
    <CardTitle>Monthly usage</CardTitle>
  </CardHeader>
  <CardContent>1,284 generations</CardContent>
</Card>`,
  },
  Badge: {
    name: "Badge",
    description: "A small label that highlights status, category, or count.",
    usage:
      "Use badges to surface metadata at a glance. Keep text to one or two words.",
    dos: [
      "Map status colors to their semantic tokens (success/warning/error/info).",
      "Keep badges short — they're labels, not sentences.",
      "Provide text, not color alone, to convey meaning.",
    ],
    donts: [
      "Don't use badges as buttons; they aren't interactive.",
      "Don't stack more than a few badges in one row.",
      "Don't rely solely on a color dot for colorblind users.",
    ],
    props: [
      { name: "variant", type: "\"neutral\" | \"success\" | \"warning\" | \"error\" | \"info\"", default: "\"neutral\"", required: false, description: "Semantic color." },
      { name: "children", type: "ReactNode", required: true, description: "Badge text." },
    ],
    variants: [
      { name: "Neutral", description: "Default category label.", preview: "badge-bg" },
      { name: "Success", description: "Positive status.", preview: "success-subtle" },
      { name: "Error", description: "Negative status.", preview: "error-subtle" },
    ],
    accessibility:
      "Conveys meaning through text plus color (WCAG 2.1 AA 1.4.1). When used as live status, wrap in an aria-live region.",
    codeExample: `<Badge variant="success">Synced</Badge>`,
  },
};

export function localComponentDoc(name: string): ComponentDoc {
  return (
    DOCS[name] ?? {
      name,
      description: `${name} component in the generated design system.`,
      usage: `Use ${name} consistently with the documented tokens and variants.`,
      dos: [`Apply ${name} tokens rather than hard-coded values.`],
      donts: [`Don't fork ${name} styling per screen.`],
      props: [
        { name: "className", type: "string", required: false, description: "Additional classes." },
        { name: "children", type: "ReactNode", required: true, description: "Content." },
      ],
      variants: [{ name: "Default", description: "Base appearance." }],
      accessibility: "Follows WCAG 2.1 AA for contrast and focus visibility.",
      codeExample: `<${name} />`,
    }
  );
}

export const CORE_COMPONENTS = ["Button", "Input", "Card", "Badge"] as const;
