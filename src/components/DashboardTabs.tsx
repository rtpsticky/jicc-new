import Link from "next/link";
import { CalendarDays, Network } from "lucide-react";
import { cn } from "@/lib/utils";

export default function DashboardTabs({ active, labels, query }: { active: "meetings" | "network"; labels: [string, string]; query: string }) {
  const tabs = [
    { key: "meetings", href: `/dashboard${query}`, label: labels[0], icon: CalendarDays },
    { key: "network", href: `/dashboard/network${query}`, label: labels[1], icon: Network },
  ];
  return (
    <div className="mt-6 flex gap-1 rounded-xl border border-slate-200 bg-white/80 p-1 sm:w-fit">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          className={cn(
            "flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition",
            active === t.key ? "bg-brand-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50",
          )}
        >
          <t.icon className="h-4 w-4" />
          {t.label}
        </Link>
      ))}
    </div>
  );
}
