"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardCheck, LayoutGrid, CalendarDays, Building2, ListChecks, MessageSquareDashed, Users, History } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = { LayoutGrid, ClipboardCheck, CalendarDays, Building2, ListChecks, MessageSquareDashed, Users, History };
export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number; section?: string };

export default function AdminNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
      {items.map((it, i, all) => {
        const Icon = ICONS[it.icon];
        const active = it.href === "/admin" ? pathname === "/admin" : pathname.startsWith(it.href);
        const header = it.section && (i === 0 || all[i - 1].section !== it.section) ? it.section : null;
        return (
          <div key={it.href} className="contents">
            {header && <div className="hidden px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400 lg:block">{header}</div>}
            <Link
              href={it.href}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition",
                active ? "bg-brand-600 text-white shadow-sm shadow-brand-900/10" : "text-slate-600 hover:bg-white hover:text-slate-900",
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="whitespace-nowrap">{it.label}</span>
              {!!it.badge && <span className={cn("chip ml-auto", active ? "bg-white/20 text-white" : "bg-red-100 text-red-700")}>{it.badge}</span>}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}
