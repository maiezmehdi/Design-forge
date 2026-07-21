"use client";

import { useEffect } from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FONT_CATALOG,
  FONT_CATEGORIES,
  matchFont,
  stackFor,
  loadGoogleFonts,
} from "@/lib/fonts";

/**
 * Font-family picker. `value` and the value passed to `onChange` are both CSS
 * font stacks (what token values store). Options render in their own typeface.
 */
export function FontPicker({
  value,
  onChange,
  id,
}: {
  value: string;
  onChange: (stack: string) => void;
  id?: string;
}) {
  const selected = matchFont(value);

  // Load the whole catalog once so options preview in their real typeface,
  // plus the current selection.
  useEffect(() => {
    loadGoogleFonts(FONT_CATALOG.map((f) => f.name));
  }, []);

  return (
    <Select
      value={selected?.name ?? ""}
      onValueChange={(name) => onChange(stackFor(name))}
    >
      <SelectTrigger id={id} style={{ fontFamily: value }}>
        <SelectValue placeholder="Custom font">
          {selected?.name ?? "Custom"}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {FONT_CATEGORIES.map(({ key, label }) => {
          const fonts = FONT_CATALOG.filter((f) => f.category === key);
          if (fonts.length === 0) return null;
          return (
            <SelectGroup key={key}>
              <div className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                {label}
              </div>
              {fonts.map((f) => (
                <SelectItem key={f.name} value={f.name}>
                  <span style={{ fontFamily: f.stack }}>{f.name}</span>
                </SelectItem>
              ))}
            </SelectGroup>
          );
        })}
      </SelectContent>
    </Select>
  );
}
