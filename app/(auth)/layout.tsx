import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh df-aurora lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border p-12 lg:flex">
        <Link href="/">
          <Logo />
        </Link>
        <div className="relative z-10">
          <h2 className="max-w-sm text-3xl font-semibold leading-tight tracking-tight">
            From a brand brief to a documented design system in{" "}
            <span className="text-primary">under 10 minutes.</span>
          </h2>
          <p className="mt-4 max-w-md text-sm text-muted-foreground">
            DesignForge generates DTCG-standard tokens, writes component docs, and
            syncs everything bidirectionally with Figma.
          </p>
        </div>
        <div className="flex gap-2">
          {["#6C63FF", "#22D1A0", "#F97316", "#EF4444", "#3B82F6"].map((c) => (
            <span
              key={c}
              className="size-8 rounded-lg ring-1 ring-inset ring-white/10"
              style={{ background: c }}
            />
          ))}
        </div>
        <div
          className="pointer-events-none absolute -right-24 top-1/3 size-96 rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(108,99,255,0.25), transparent 70%)" }}
        />
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm df-fade-up">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
