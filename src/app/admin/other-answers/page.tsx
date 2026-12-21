import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { requireRole } from "@/lib/auth";
import { getLookups, type LookupTable } from "@/lib/lookups";
import { FIELD_LABEL, OTHER_FIELDS, splitOther } from "@/lib/other-fields";
import { Badge, Empty } from "@/components/ui";
import { cn } from "@/lib/utils";
import AdminTitle from "../AdminTitle";
import PromoteForm from "./PromoteForm";

export const metadata: Metadata = { title: "คำตอบ “อื่น ๆ”" };

type Agg = { value: string; count: number; ids: number[] };

export default async function OtherAnswersPage({ searchParams }: { searchParams: Promise<{ entity?: string }> }) {
  await requireRole("admin");
  const sp = await searchParams;
  const entity = sp.entity === "contact" ? "contact" : "meeting";
  const [{ lang }, lk] = await Promise.all([getT(), getLookups()]);
  const th = lang === "th";
  const rows =
    entity === "meeting"
      ? await prisma.meeting.findMany({ where: { deletedAt: null }, select: { id: true, otherAnswers: true } })
      : await prisma.contact.findMany({ where: { deletedAt: null }, select: { id: true, otherAnswers: true } });

  const fields = OTHER_FIELDS[entity] as Record<string, LookupTable>;
  const agg: Record<string, Map<string, Agg>> = {};
  for (const r of rows) {
    const o = (r.otherAnswers ?? {}) as Record<string, string>;
    for (const [k, v] of Object.entries(o)) {
      if (!(k in fields) || !v) continue;
      agg[k] ??= new Map();
      for (const token of splitOther(v)) {
        const key = token.toLowerCase();
        const e = agg[k].get(key) ?? { value: token, count: 0, ids: [] };
        e.count++;
        e.ids.push(r.id);
        agg[k].set(key, e);
      }
    }
  }
  const sections = Object.keys(fields).filter((k) => agg[k]?.size);
  const href = entity === "meeting" ? "/meetings" : "/network";

  return (
    <>
      <AdminTitle
        title={th ? "สรุปคำตอบ “อื่น ๆ”" : "“Other” answers"}
        subtitle={
          th
            ? "ข้อความที่ผู้ตอบพิมพ์เองในช่อง “อื่น ๆ” — กด “เพิ่มเป็นตัวเลือก” เพื่อสร้าง/รวมเป็นตัวเลือก ระบบจะย้ายคำตอบของทุกรายการที่ตรงกันไปเป็นตัวเลือกนั้น"
            : "Free-text answers. “Make an option” creates or merges an option and moves every matching answer to it."
        }
      />
      <div className="mb-5 flex gap-1 rounded-xl border border-slate-200 bg-white p-1 sm:w-fit">
        {(["meeting", "contact"] as const).map((e) => (
          <Link key={e} href={`/admin/other-answers?entity=${e}`} className={cn("rounded-lg px-4 py-1.5 text-sm font-medium", entity === e ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50")}>
            {e === "meeting" ? (th ? "การประชุม" : "Meetings") : th ? "หน่วยงาน" : "Organizations"}
          </Link>
        ))}
      </div>
      {sections.length === 0 && <Empty title={th ? "ไม่มีคำตอบ “อื่น ๆ”" : "No “Other” answers"} />}
      <div className="space-y-6">
        {sections.map((k) => {
          const list = [...agg[k].values()].sort((a, b) => b.count - a.count);
          const table = fields[k];
          const opts = (lk[table] as { id: number; nameEn: string; nameTh: string | null }[]).map((o) => ({ id: o.id, name: th ? o.nameTh || o.nameEn : o.nameEn }));
          return (
            <section key={k} className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h2 className="font-semibold text-slate-800">{th ? FIELD_LABEL[k]?.th : FIELD_LABEL[k]?.en}</h2>
                <Badge tone="slate">{list.length} {th ? "ข้อความ" : "values"}</Badge>
              </div>
              <ul className="divide-y divide-slate-100">
                {list.map((a) => (
                  <li key={a.value} className="flex flex-wrap items-start gap-3 px-5 py-3">
                    <span className={cn("chip mt-0.5 shrink-0", a.count >= 3 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600")}>×{a.count}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-slate-800">{a.value.length > 220 ? a.value.slice(0, 220) + "…" : a.value}</div>
                      <div className="mt-0.5 flex flex-wrap gap-1.5 text-xs">
                        {a.ids.slice(0, 8).map((id) => (
                          <Link key={id} href={`${href}/${id}`} className="text-brand-700 hover:underline">#{id}</Link>
                        ))}
                        {a.ids.length > 8 && <span className="text-slate-400">+{a.ids.length - 8}</span>}
                      </div>
                    </div>
                    <div className="w-full sm:w-auto">
                      <PromoteForm entity={entity} field={k} value={a.value} table={table} options={opts} th={th} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
