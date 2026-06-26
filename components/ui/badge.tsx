import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-accent-muted text-primary",
        neutral: "border-border-strong/60 bg-secondary text-muted-foreground",
        success:
          "border-transparent bg-[color:var(--success)]/15 text-[color:var(--success)]",
        warning:
          "border-transparent bg-[color:var(--warning)]/15 text-[color:var(--warning)]",
        error:
          "border-transparent bg-[color:var(--error)]/15 text-[color:var(--error)]",
        info: "border-transparent bg-[#3B82F6]/15 text-[#60A5FA]",
        outline: "border-border-strong/70 text-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
