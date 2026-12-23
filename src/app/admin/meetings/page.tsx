import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma, RecordStatus } from "@prisma/client";
import { Download, Eye, FilePlus2, Pencil, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { getUser, hasRole } from "@/lib/auth";
import { fmtDate, fmtNum, nm } from "@/lib/utils";
import { Empty, Pagination, StatusBadge } from "@/components/ui";
import AdminTitle from "../AdminTitle";
import StatusTabs from "../StatusTabs";
import { DeleteButton } from "../RowActions";
import { withBase } from "@/lib/base-path";

export const metadata: Metadata = { title: "จัดการการประชุม" };
const PER = 25;

export default async function AdminMeetings({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const [{ lang, t }, user] = await Promise.all([getT(), getUser()]);
  const th = lang === "th";
  const status = ["approved", "pending", "rejected", "deleted"].includes(sp.status ?? "") ? sp.status! : "all";
  const q = sp.q?.trim() ?? "";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const text: Prisma.MeetingWhereInput = q
    ? { OR: [{ meetingName: { contains: q, mode: "insensitive" } }, { organizerOther: { contains: q, mode: "insensitive" } }, { organizer: { nameEn: { contains: q, mode: "insensitive" } } }] }
    : {};
  const byStatus = (s: string): Prisma.MeetingWhereInput =>
    s === "deleted" ? { deletedAt: { not: null } } : s === "all" ? { deletedAt: null } : { deletedAt: null, status: s as RecordStatus };
  const where = { AND: [text, byStatus(status)] };
  const [rows, total, ...counts] = await Promise.all([
    prisma.meeting.findMany({ where, include: { organizer: true, meetingFormat: true, createdBy: { select: { displayName: true } } }, orderBy: [{ meetingDate: "desc" }, { id: "desc" }], skip: (page - 1) * PER, take: PER }),
    prisma.meeting.count({ where }),
    ...["all", "approved", "pending", "rejected", "deleted"].map((s) => prisma.meeting.count({ where: { AND: [text, byStatus(s)] } })),
  ]);
  const countMap = Object.fromEntries(["all", "approved", "pending", "rejected", "deleted"].map((s, i) => [s, counts[i]]));
  const admin = hasRole(user, "admin");

  return (
    <>
      <AdminTitle
        title={th ? "จัดการการประชุม" : "Manage meetings"}
        actions={
          <>
            <a href={withBase("/api/export/meetings")} className="btn btn-secondary"><Download className="h-4 w-4" />{t.common.export}</a>
            <Link href="/submit/meeting" className="btn btn-primary"><FilePlus2 className="h-4 w-4" />{th ? "เพิ่มการประชุม" : "Add meeting"}</Link>
          </>
        }
      />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusTabs base="/admin/meetings" current={status} counts={countMap} th={th} q={q} />
        <form className="relative lg:w-80">
          <input type="hidden" name="status" value={status} />
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input name="q" defaultValue={q} placeholder={th ? "ค้นหาชื่อการประชุม / ผู้จัด" : "Search name / host"} className="input pl-10" />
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
                  <th className="w-12">#</th>
                  <th className="min-w-72">{t.m.name}</th>
                  <th className="whitespace-nowrap">{t.m.date}</th>
                  <th className="min-w-40">{t.m.organizer}</th>
                  <th className="text-right">{th ? "คน" : "Ppl"}</th>
                  <th>{th ? "สถานะ" : "Status"}</th>
                  <th className="text-right">{th ? "จัดการ" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td className="text-xs text-slate-400">{m.id}</td>
                    <td>
                      <div className="font-medium text-slate-800">{m.meetingName}</div>
                      <div className="text-xs text-slate-400">{nm(m.meetingFormat, lang)}{m.createdBy ? ` · ${m.createdBy.displayName}` : ""}</div>
                    </td>
                    <td className="whitespace-nowrap text-slate-600">{fmtDate(m.meetingDate, lang)}</td>
                    <td className="text-slate-600">{m.organizer ? nm(m.organizer, lang) : m.organizerOther}</td>
                    <td className="text-right tabular-nums">{fmtNum(m.participantsNumber)}</td>
                    <td>{m.deletedAt ? <span className="chip bg-slate-200 text-slate-600">{th ? "ถูกลบ" : "Deleted"}</span> : <StatusBadge status={m.status} lang={lang} />}</td>
                    <td>
                      <div className="flex justify-end gap-1">
                        {!m.deletedAt && (
                          <>
                            <Link href={`/meetings/${m.id}`} className="btn btn-ghost btn-sm" aria-label="view"><Eye className="h-4 w-4" /></Link>
                            <Link href={`/submit/meeting?id=${m.id}`} className="btn btn-ghost btn-sm" aria-label="edit"><Pencil className="h-4 w-4" /></Link>
                          </>
                        )}
                        {admin && <DeleteButton entity="meeting" id={m.id} th={th} deleted={!!m.deletedAt} />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <Pagination page={page} pages={Math.ceil(total / PER)} lang={lang} hrefFor={(p) => `/admin/meetings?status=${status}${q ? `&q=${encodeURIComponent(q)}` : ""}&page=${p}`} />
    </>
  );
}
