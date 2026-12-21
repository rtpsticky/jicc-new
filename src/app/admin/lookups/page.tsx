import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ListChecks } from "lucide-react";
import { getT } from "@/lib/i18n";
import { requireRole } from "@/lib/auth";
import { getLookups, LOOKUP_TABLES, type LookupTable } from "@/lib/lookups";
import AdminTitle from "../AdminTitle";

export const metadata: Metadata = { title: "รายการตัวเลือก" };

export default async function LookupsIndex() {
  await requireRole("admin");
  const [{ lang }, lk] = await Promise.all([getT(), getLookups()]);
  const th = lang === "th";
  return (
    <>
      <AdminTitle
        title={th ? "รายการตัวเลือก" : "Option lists"}
        subtitle={th ? "เพิ่ม แก้ไข เรียงลำดับ และปิดใช้งานตัวเลือกในฟอร์ม — ตัวเลือกที่ถูกใช้แล้วจะปิดแทนการลบ เพื่อให้ข้อมูลเก่ายังแสดงชื่อเดิม" : "Add, edit, reorder or deactivate form options. Used options are deactivated rather than deleted."}
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(Object.keys(LOOKUP_TABLES) as LookupTable[]).map((k) => {
          const rows = lk[k] as { isActive: boolean }[];
          const active = rows.filter((r) => r.isActive).length;
          return (
            <Link key={k} href={`/admin/lookups/${k}`} className="card group flex items-center gap-4 p-5 transition hover:border-brand-200 hover:shadow-md">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><ListChecks className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <div className="font-medium text-slate-800">{th ? LOOKUP_TABLES[k].th : LOOKUP_TABLES[k].en}</div>
                <div className="text-xs text-slate-500">
                  {active} {th ? "ใช้งาน" : "active"}
                  {rows.length > active && ` · ${rows.length - active} ${th ? "ปิดอยู่" : "inactive"}`}
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
            </Link>
          );
        })}
      </div>
    </>
  );
}
