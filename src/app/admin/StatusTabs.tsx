import Link from "next/link";
import { cn } from "@/lib/utils";

export default function StatusTabs({ base, current, counts, th, q }: { base: string; current: string; counts: Record<string, number>; th: boolean; q?: string }) {
  const tabs = [
    { k: "all", l: th ? "ทั้งหมด" : "All" },
    { k: "approved", l: th ? "เผยแพร่" : "Approved" },
    { k: "pending", l: th ? "รอตรวจ" : "Pending" },
    { k: "rejected", l: th ? "ไม่อนุมัติ" : "Rejected" },
    { k: "deleted", l: th ? "ถูกลบ" : "Deleted" },
  ];
  return (
    <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">
      {tabs.map((t) => (
        <Link
          key={t.k}
          href={`${base}?status=${t.k}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
          className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium", current === t.k ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50")}
        >
          {t.l}
          <span className={cn("chip", current === t.k ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500")}>{counts[t.k] ?? 0}</span>
        </Link>
      ))}
    </div>
  );
}
