import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative grid size-8 place-items-center rounded-lg bg-gradient-to-br from-primary to-[#4d44e3] text-primary-foreground shadow-[0_4px_14px_-4px_rgba(53,37,205,0.7)]",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" aria-hidden>
        <path
          d="M5 12 L12 5 L19 12 L12 19 Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="2.4" fill="currentColor" />
      </svg>
    </span>
  );
}

export function Logo({
  className,
  collapsed,
}: {
  className?: string;
  collapsed?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      {!collapsed && (
        <span className="text-[15px] font-semibold tracking-tight">
          Zenith<span className="text-primary"> Foundry</span>
        </span>
      )}
    </div>
  );
}
