// Render a design system as a shareable, developer-ready handoff document
// (Markdown). Used for copy/download from the handoff canvas.

import type { DesignSystem, DesignTokens, TokenGroup, ComponentDoc } from "./types";

function groupMd(title: string, group: TokenGroup | undefined): string {
  if (!group || Object.keys(group).length === 0) return "";
  const rows = Object.entries(group).map(
    ([name, token]) =>
      `| \`${name}\` | \`${token.$value}\` | ${token.$description ?? ""} |`,
  );
  return `#### ${title}\n\n| Token | Value | Description |\n| --- | --- | --- |\n${rows.join("\n")}\n`;
}

function colorSectionMd(tokens: DesignTokens): string {
  const parts: string[] = ["### Color\n"];
  for (const [group, entries] of Object.entries(tokens.color.semantic)) {
    parts.push(groupMd(`Semantic · ${group}`, entries as TokenGroup));
  }
  for (const [group, entries] of Object.entries(tokens.color.component)) {
    if (entries) parts.push(groupMd(`Component · ${group}`, entries as TokenGroup));
  }
  return parts.filter(Boolean).join("\n");
}

function componentMd(doc: ComponentDoc): string {
  const props = doc.props.length
    ? `**Props**\n\n| Prop | Type | Default | Required |\n| --- | --- | --- | --- |\n${doc.props
        .map(
          (p) =>
            `| \`${p.name}\` | \`${p.type}\` | ${p.default ? `\`${p.default}\`` : "—"} | ${p.required ? "yes" : "no"} |`,
        )
        .join("\n")}\n`
    : "";
  const variants = doc.variants.length
    ? `**Variants:** ${doc.variants.map((v) => v.name).join(", ")}\n`
    : "";
  return `### ${doc.name}

${doc.description}

**Usage.** ${doc.usage}

**Do**
${doc.dos.map((d) => `- ${d}`).join("\n")}

**Don't**
${doc.donts.map((d) => `- ${d}`).join("\n")}

${variants}
${props}
**Accessibility.** ${doc.accessibility}

\`\`\`tsx
${doc.codeExample}
\`\`\`
`;
}

export function systemToMarkdown(system: DesignSystem): string {
  const { tokens, brief } = system;
  const docs = system.docs ? Object.values(system.docs) : [];

  const foundations = [
    colorSectionMd(tokens),
    "### Typography\n",
    groupMd("Font family", tokens.typography.fontFamily),
    groupMd("Font size", tokens.typography.fontSize),
    groupMd("Font weight", tokens.typography.fontWeight),
    groupMd("Line height", tokens.typography.lineHeight),
    groupMd("Letter spacing", tokens.typography.letterSpacing),
    "### Space & shape\n",
    groupMd("Spacing", tokens.spacing),
    groupMd("Radius", tokens.borderRadius),
    groupMd("Border width", tokens.borderWidth),
    groupMd("Elevation", tokens.shadow),
    groupMd("Opacity", tokens.opacity),
    "### Layout & motion\n",
    groupMd("Breakpoints", tokens.breakpoint),
    groupMd("Duration", tokens.duration),
    groupMd("Easing", tokens.easing),
    groupMd("Z-index", tokens.zIndex),
  ]
    .filter(Boolean)
    .join("\n");

  const componentsMd = docs.length
    ? docs.map(componentMd).join("\n---\n\n")
    : "_No component documentation yet. Generate it from the Components tab._";

  return `# ${system.name} — Design System

**Industry:** ${brief.industry || "—"}  ·  **Tone:** ${brief.tone}  ·  **Modes:** ${brief.darkMode ? "light + dark" : "light"}

${system.notes?.trim() ? `## Overview\n\n${system.notes.trim()}\n` : ""}
## Foundations

${foundations}

## Components

${componentsMd}

---
_Generated with Zenith Foundry._
`;
}
