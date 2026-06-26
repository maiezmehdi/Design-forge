import { generateDesignSystemLocal } from "./generator";
import type { Brief, DesignSystem } from "./types";
import { uid } from "./utils";

export const SAMPLE_BRIEFS: Brief[] = [
  {
    name: "Northwind",
    industry: "fintech",
    tone: "corporate",
    colors: { primary: "#2563EB", accent: "#22D1A0" },
    fontPreference: "auto",
    darkMode: true,
  },
  {
    name: "Sprout",
    industry: "healthcare",
    tone: "friendly",
    colors: { primary: "#16A34A", accent: "#F97316" },
    fontPreference: "sans",
    darkMode: true,
  },
  {
    name: "Lumen",
    industry: "saas",
    tone: "bold",
    colors: { primary: "#6C63FF", accent: "#EC4899" },
    fontPreference: "auto",
    darkMode: true,
  },
];

export function buildSampleSystem(brief: Brief): DesignSystem {
  const now = new Date().toISOString();
  return {
    id: uid("ds"),
    name: brief.name,
    industry: brief.industry,
    brief,
    tokens: generateDesignSystemLocal(brief),
    created_at: now,
    updated_at: now,
  };
}

export function seedSampleSystems(): DesignSystem[] {
  return SAMPLE_BRIEFS.map((b) => {
    const sys = buildSampleSystem(b);
    // Stagger timestamps so the dashboard lists them in a believable order.
    return sys;
  });
}
