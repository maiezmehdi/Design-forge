"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Sparkles,
  Layers,
  Settings,
  Plus,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react";
import { useState } from "react";
import { Logo, LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { useDesignSystems } from "@/hooks/use-design-system";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/new", label: "New system", icon: Sparkles },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function DsSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { systems } = useDesignSystems();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-svh shrink-0 flex-col border-r border-border bg-surface/40 backdrop-blur-xl md:flex transition-[width] duration-300",
        collapsed ? "w-[72px]" : "w-64",
      )}
    >
      <div className="flex h-16 items-center justify-between px-4">
        <Link href="/" aria-label="Zenith Foundry home">
          {collapsed ? <LogoMark /> : <Logo />}
        </Link>
        <button
          onClick={() => setCollapsed((c) => !c)}
          className={cn(
            "rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
            collapsed && "hidden",
          )}
          aria-label="Collapse sidebar"
        >
          <PanelLeftClose className="size-4" />
        </button>
      </div>

      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          className="mx-auto mb-2 rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
          aria-label="Expand sidebar"
        >
          <PanelLeft className="size-4" />
        </button>
      )}

      <div className="px-3">
        <Button asChild className="w-full justify-center gap-2" size={collapsed ? "icon" : "default"}>
          <Link href="/new">
            <Plus className="size-4" />
            {!collapsed && "New design system"}
          </Link>
        </Button>
      </div>

      <nav className="mt-4 flex flex-col gap-1 px-3">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive(href)
                ? "bg-accent-muted text-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              collapsed && "justify-center px-0",
            )}
            title={collapsed ? label : undefined}
          >
            <Icon
              className={cn(
                "size-4 shrink-0",
                isActive(href) ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
              )}
            />
            {!collapsed && label}
          </Link>
        ))}
      </nav>

      {!collapsed && (
        <div className="mt-6 flex min-h-0 flex-1 flex-col px-3">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
            Your systems
          </p>
          <div className="flex flex-col gap-0.5 overflow-y-auto">
            {systems.slice(0, 8).map((s) => (
              <Link
                key={s.id}
                href={`/systems/${s.id}`}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm transition-colors",
                  pathname.includes(s.id)
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <span
                  className="size-3 shrink-0 rounded-full ring-1 ring-inset ring-black/5"
                  style={{ background: s.brief.colors.primary }}
                />
                <span className="truncate">{s.name}</span>
              </Link>
            ))}
            {systems.length === 0 && (
              <p className="px-3 py-2 text-xs text-muted-foreground/70">
                No systems yet.
              </p>
            )}
          </div>
        </div>
      )}

      <div className={cn("mt-auto p-3", collapsed && "px-2")}>
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-lg border border-border bg-secondary/40 p-2.5",
            collapsed && "justify-center",
          )}
        >
          <Layers className="size-4 text-primary" />
          {!collapsed && (
            <div className="text-xs">
              <p className="font-medium text-foreground">Free plan</p>
              <p className="text-muted-foreground">Unlimited drafts</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
