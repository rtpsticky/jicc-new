import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma, RecordStatus } from "@prisma/client";
import { Building2, Download, Eye, MapPin, MapPinOff, Pencil, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { getUser, hasRole } from "@/lib/auth";
import { fmtDateTime } from "@/lib/utils";
import { Badge, Empty, StatusBadge, TypeBadge } from "@/components/ui";
import AdminTitle from "../AdminTitle";
import StatusTabs from "../StatusTabs";
import { DeleteButton } from "../RowActions";
import { withBase } from "@/lib/base-path";

export const metadata: Metadata = { title: "จัดการหน่วยงาน" };

export default async function AdminContacts({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; noloc?: string }> }) {
  const sp = await searchParams;
  const [{ lang, t }, user] = await Promise.all([getT(), getUser()]);
  const th = lang === "th";
  const status = ["approved", "pending", "rejected", "deleted"].includes(sp.status ?? "") ? sp.status! : "all";
  const q = sp.q?.trim() ?? "";
  const c = { contains: q, mode: "insensitive" as const };
  const text: Prisma.ContactWhereInput = q ? { OR: [{ nameEn: c }, { nameTh: c }, { abbrEn: c }, { abbrTh: c }] } : {};
  const noloc: Prisma.ContactWhereInput = sp.noloc ? { latitude: null } : {};
  const byStatus = (s: string): Prisma.ContactWhereInput =>
    s === "deleted" ? { deletedAt: { not: null } } : s === "all" ? { deletedAt: null } : { deletedAt: null, status: s as RecordStatus };
  const where = { AND: [text, noloc, byStatus(status)] };
  const [rows, ...counts] = await Promise.all([
    prisma.contact.findMany({ where, include: { organizationType: true, persons: { where: { role: "primary" } }, _count: { select: { organizations: true } } }, orderBy: { nameEn: "asc" } }),
    ...["all", "approved", "pending", "rejected", "deleted"].map((s) => prisma.contact.count({ where: { AND: [text, noloc, byStatus(s)] } })),
  ]);
  const countMap = Object.fromEntries(["all", "approved", "pending", "rejected", "deleted"].map((s, i) => [s, counts[i]]));
  const admin = hasRole(user, "admin");

  return (
    <>
      <AdminTitle
        title={th ? "จัดการหน่วยงาน" : "Manage organizations"}
        subtitle={sp.noloc ? (th ? "แสดงเฉพาะหน่วยงานที่ยังไม่มีพิกัด" : "Showing organizations without a location") : undefined}
        actions={
          <>
            <a href={withBase("/api/export/contacts")} className="btn btn-secondary"><Download className="h-4 w-4" />{t.common.export}</a>
            <Link href="/submit/contact" className="btn btn-primary"><Building2 className="h-4 w-4" />{th ? "เพิ่มหน่วยงาน" : "Add organization"}</Link>
          </>
        }
      />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusTabs base="/admin/contacts" current={status} counts={countMap} th={th} q={q} />
        <form className="relative lg:w-80">
          <input type="hidden" name="status" value={status} />
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input name="q" defaultValue={q} placeholder={th ? "ค้นหาชื่อหน่วยงาน" : "Search organization"} className="input pl-10" />
        </form>
      </div>
      {rows.length === 0 ? (
        <Empty title={t.common.noData} />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="min-w-64">{th ? "หน่วยงาน" : "Organization"}</th>
                  <th>{t.c.type}</th>
                  <th className="min-w-48">{t.c.primary}</th>
                  <th>{th ? "พิกัด" : "Map"}</th>
                  <th>{th ? "สถานะ" : "Status"}</th>
                  <th className="whitespace-nowrap">{t.common.lastUpdated}</th>
                  <th className="text-right">{th ? "จัดการ" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="font-medium text-slate-800">{r.nameTh || r.nameEn}</div>
                      <div className="text-xs text-slate-400">
                        {r.nameTh ? r.nameEn : ""} {r.abbrEn ? `· ${r.abbrEn}` : ""} {r._count.organizations > 0 && <Badge tone="brand" className="ml-1">{th ? "ผูกรายชื่อประชุม" : "linked"}</Badge>}
                      </div>
                    </td>
                    <td><TypeBadge type={r.organizationType} lang={lang} /></td>
                    <td className="text-xs text-slate-600">
                      {r.persons[0] ? (
                        <>
                          <div className="font-medium text-slate-700">{r.persons[0].nameTh || r.persons[0].nameEn}</div>
                          <div>{r.persons[0].phone}</div>
                          <div className="break-all">{r.persons[0].email}</div>
                        </>
                      ) : "-"}
                    </td>
                    <td>{r.latitude ? <MapPin className="h-4 w-4 text-moph-600" /> : <MapPinOff className="h-4 w-4 text-slate-300" />}</td>
                    <td>{r.deletedAt ? <span className="chip bg-slate-200 text-slate-600">{th ? "ถูกลบ" : "Deleted"}</span> : <StatusBadge status={r.status} lang={lang} />}</td>
                    <td className="whitespace-nowrap text-xs text-slate-500">{fmtDateTime(r.updatedAt, lang)}</td>
                    <td>
                      <div className="flex justify-end gap-1">
                        {!r.deletedAt && (
                          <>
                            <Link href={`/network/${r.id}`} className="btn btn-ghost btn-sm" aria-label="view"><Eye className="h-4 w-4" /></Link>
                            <Link href={`/submit/contact?id=${r.id}`} className="btn btn-ghost btn-sm" aria-label="edit"><Pencil className="h-4 w-4" /></Link>
                          </>
                        )}
                        {admin && <DeleteButton entity="contact" id={r.id} th={th} deleted={!!r.deletedAt} />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
