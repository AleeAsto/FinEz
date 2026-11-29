"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FigmaIcon } from "@/components/ui/figma-icon";
import { isActiveRoute } from "@/lib/navigation";
import type { NavigationItem } from "@/types/navigation";

export function Navigation({ items, onNavigate }: { items: readonly NavigationItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navegación principal" className="space-y-0.5 px-3">
      {items.map((item) => {
        const active = isActiveRoute(pathname, item.href);
        return (
          <Link key={item.href} href={item.href} onNavigate={onNavigate} aria-current={active ? "page" : undefined}
            className={`flex min-h-9 items-center gap-3 rounded-lg px-3 py-2 text-sm leading-5 transition-colors ${active ? "bg-primary text-white shadow-panel" : "text-muted hover:bg-soft hover:text-foreground"}`}>
            <span className="flex w-5 shrink-0 items-center justify-center"><FigmaIcon name={item.icon} className={active ? "brightness-0 invert" : "brightness-0 opacity-70"} /></span>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
