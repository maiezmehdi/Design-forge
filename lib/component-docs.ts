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
  Select: {
    name: "Select",
    description: "A control for choosing a single option from a short, known list.",
    usage:
      "Use for 5–15 mutually exclusive options. Below 5, prefer radios; above ~15, prefer a searchable combobox.",
    dos: [
      "Always render a visible label and a sensible default or placeholder.",
      "Order options logically (frequency, alphabetical, or numeric).",
      "Keep option labels short and parallel in phrasing.",
    ],
    donts: [
      "Don't use a select for boolean choices — use a switch or checkbox.",
      "Don't nest more than one level of option groups.",
      "Don't trigger navigation on change without a confirming action.",
    ],
    props: [
      { name: "value", type: "string", required: false, description: "Controlled selected value." },
      { name: "onValueChange", type: "(v: string) => void", required: false, description: "Selection handler." },
      { name: "disabled", type: "boolean", default: "false", required: false, description: "Disables the control." },
      { name: "placeholder", type: "string", required: false, description: "Shown when nothing is selected." },
    ],
    variants: [
      { name: "Default", description: "Closed, resting state." },
      { name: "Open", description: "Listbox expanded." },
      { name: "Disabled", description: "Non-interactive." },
    ],
    accessibility:
      "Implements the listbox pattern with full keyboard support (Up/Down, Home/End, type-ahead) and aria-activedescendant (WCAG 2.1 AA 4.1.2). Trigger exposes aria-expanded.",
    codeExample: `<Select value={plan} onValueChange={setPlan}>
  <SelectTrigger><SelectValue placeholder="Choose a plan" /></SelectTrigger>
  <SelectContent>
    <SelectItem value="pro">Pro</SelectItem>
  </SelectContent>
</Select>`,
  },
  Checkbox: {
    name: "Checkbox",
    description: "A control for toggling an independent boolean, or selecting many from a set.",
    usage:
      "Use for optional, non-exclusive choices. For a single on/off setting that applies immediately, prefer a switch.",
    dos: [
      "Make the label clickable and associated with the input.",
      "Use an indeterminate state for partially-selected groups.",
      "Group related checkboxes under a fieldset with a legend.",
    ],
    donts: [
      "Don't use a checkbox when only one option may be chosen — use radios.",
      "Don't apply a checkbox change instantly if it needs a Save action.",
      "Don't rely on the check color alone to signal selection.",
    ],
    props: [
      { name: "checked", type: "boolean | \"indeterminate\"", required: false, description: "Controlled state." },
      { name: "onCheckedChange", type: "(c: boolean) => void", required: false, description: "Change handler." },
      { name: "disabled", type: "boolean", default: "false", required: false, description: "Disables the control." },
    ],
    variants: [
      { name: "Unchecked", description: "Off state." },
      { name: "Checked", description: "On state, brand fill." },
      { name: "Indeterminate", description: "Mixed/partial state." },
    ],
    accessibility:
      "Renders a native checkbox (or role=checkbox with aria-checked). Space toggles. Meets WCAG 2.1 AA 1.4.11 for the control boundary contrast.",
    codeExample: `<label className="flex items-center gap-2">
  <Checkbox checked={agree} onCheckedChange={setAgree} /> I agree
</label>`,
  },
  Switch: {
    name: "Switch",
    description: "A toggle for a single setting that takes effect immediately.",
    usage:
      "Use for instant on/off preferences (notifications, dark mode). If the change needs saving, use a checkbox instead.",
    dos: [
      "Apply the change the moment the switch flips.",
      "Label the setting, not the states — the position conveys on/off.",
      "Use the on-color from the switch tokens for the active track.",
    ],
    donts: [
      "Don't pair a switch with a Save button — that contradicts its instant nature.",
      "Don't use switches for mutually exclusive options.",
      "Don't animate so slowly that state feels unconfirmed.",
    ],
    props: [
      { name: "checked", type: "boolean", required: false, description: "Controlled state." },
      { name: "onCheckedChange", type: "(c: boolean) => void", required: false, description: "Change handler." },
      { name: "disabled", type: "boolean", default: "false", required: false, description: "Disables the control." },
    ],
    variants: [
      { name: "Off", description: "Neutral track, thumb left." },
      { name: "On", description: "Brand track, thumb right." },
    ],
    accessibility:
      "Uses role=switch with aria-checked (WCAG 2.1 AA 4.1.2). Toggles on Space/Enter. Track meets 3:1 non-text contrast (1.4.11).",
    codeExample: `<Switch checked={darkMode} onCheckedChange={setDarkMode} />`,
  },
  Alert: {
    name: "Alert",
    description: "An inline message that communicates status, feedback, or important context.",
    usage:
      "Use for contextual, non-blocking messages tied to a region of the page. For transient confirmations, use a toast; for blocking decisions, a dialog.",
    dos: [
      "Map the variant to its semantic token set (info/success/warning/error).",
      "Lead with a concise title, then a short explanatory line.",
      "Pair the color with an icon and text so meaning isn't color-only.",
    ],
    donts: [
      "Don't stack multiple alerts for the same issue.",
      "Don't use an error alert for a routine confirmation.",
      "Don't auto-dismiss critical alerts the user must act on.",
    ],
    props: [
      { name: "variant", type: "\"info\" | \"success\" | \"warning\" | \"error\"", default: "\"info\"", required: false, description: "Semantic tone." },
      { name: "title", type: "string", required: false, description: "Short heading." },
      { name: "children", type: "ReactNode", required: true, description: "Message body." },
    ],
    variants: [
      { name: "Info", description: "Neutral context.", preview: "alert-info-bg" },
      { name: "Success", description: "Positive outcome.", preview: "alert-success-bg" },
      { name: "Warning", description: "Caution.", preview: "alert-warning-bg" },
      { name: "Error", description: "Problem to resolve.", preview: "alert-error-bg" },
    ],
    accessibility:
      "Uses role=alert (or role=status for non-urgent) so assistive tech announces it (WCAG 2.1 AA 4.1.3). Text meets 1.4.3 contrast on the tinted surface.",
    codeExample: `<Alert variant="warning" title="Unsaved changes">
  Save before you leave this page.
</Alert>`,
  },
  Tabs: {
    name: "Tabs",
    description: "Switches between related views within the same context, without navigation.",
    usage:
      "Use for a small number of peer sections of one entity. Keep 2–6 tabs; beyond that, consider a menu or separate pages.",
    dos: [
      "Keep tab labels to one or two words.",
      "Preserve each tab's state when switching where practical.",
      "Show a clear active indicator using the tabs tokens.",
    ],
    donts: [
      "Don't use tabs for a sequential flow — use a stepper.",
      "Don't hide critical actions behind an inactive tab.",
      "Don't wrap tabs onto multiple lines; scroll instead.",
    ],
    props: [
      { name: "value", type: "string", required: false, description: "Active tab value (controlled)." },
      { name: "onValueChange", type: "(v: string) => void", required: false, description: "Tab change handler." },
      { name: "defaultValue", type: "string", required: false, description: "Initial active tab." },
    ],
    variants: [
      { name: "Underline", description: "Indicator bar under the active tab.", preview: "tabs-indicator" },
      { name: "Active", description: "Emphasized label.", preview: "tabs-fg-active" },
    ],
    accessibility:
      "Implements the tabs pattern: role=tablist/tab/tabpanel, Left/Right arrow navigation, and aria-selected (WCAG 2.1 AA 4.1.2).",
    codeExample: `<Tabs defaultValue="tokens">
  <TabsList>
    <TabsTrigger value="tokens">Tokens</TabsTrigger>
    <TabsTrigger value="docs">Docs</TabsTrigger>
  </TabsList>
  <TabsContent value="tokens">…</TabsContent>
</Tabs>`,
  },
  Dialog: {
    name: "Dialog",
    description: "A modal overlay that interrupts the flow to focus on a single task or decision.",
    usage:
      "Use sparingly for focused tasks or confirmations that need the user's full attention. For non-blocking info, prefer an alert or toast.",
    dos: [
      "Give every dialog a clear title and a primary action.",
      "Trap focus while open and restore it to the trigger on close.",
      "Dim the background with the backdrop opacity token.",
    ],
    donts: [
      "Don't stack dialogs on top of dialogs.",
      "Don't put long, scrollable forms in a dialog — use a page.",
      "Don't remove the close affordance for dismissible dialogs.",
    ],
    props: [
      { name: "open", type: "boolean", required: false, description: "Controlled visibility." },
      { name: "onOpenChange", type: "(o: boolean) => void", required: false, description: "Open/close handler." },
      { name: "children", type: "ReactNode", required: true, description: "Dialog content." },
    ],
    variants: [
      { name: "Default", description: "Centered modal." },
      { name: "Destructive", description: "Confirmation for irreversible actions." },
    ],
    accessibility:
      "Uses role=dialog with aria-modal, labelled by its title. Focus is trapped and Escape closes it (WCAG 2.1 AA 2.1.2, 2.4.3).",
    codeExample: `<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent>
    <DialogTitle>Delete system?</DialogTitle>
    <DialogDescription>This cannot be undone.</DialogDescription>
  </DialogContent>
</Dialog>`,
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

export const CORE_COMPONENTS = [
  "Button",
  "Input",
  "Textarea",
  "Select",
  "Checkbox",
  "Radio",
  "Switch",
  "Card",
  "Badge",
  "Alert",
  "Tabs",
  "Tooltip",
  "Dialog",
  "Avatar",
  "Table",
  "Toast",
] as const;
