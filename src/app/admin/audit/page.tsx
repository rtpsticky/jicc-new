import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { requireRole } from "@/lib/auth";
import { fmtDateTime } from "@/lib/utils";
import { Pagination } from "@/components/ui";
import AdminTitle from "../AdminTitle";

export const metadata: Metadata = { title: "ประวัติการแก้ไข" };
const PER = 50;

const tone: Record<string, string> = {
  create: "bg-moph-50 text-moph-700",
  update: "bg-brand-50 text-brand-700",
  delete: "bg-red-50 text-red-700",
  approve: "bg-moph-50 text-moph-700",
  reject: "bg-amber-50 text-amber-700",
};

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireRole("admin");
  const [{ lang }, sp] = await Promise.all([getT(), searchParams]);
  const th = lang === "th";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const [total, logs] = await Promise.all([
    prisma.auditLog.count(),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { user: { select: { displayName: true, username: true } } } }),
  ]);
  const link = (entity: string, id: string | null) => (id && entity === "meeting" ? `/meetings/${id}` : id && entity === "contact" ? `/network/${id}` : null);
  return (
    <>
      <AdminTitle title={th ? "ประวัติการแก้ไข" : "Audit log"} subtitle={th ? "ใคร ทำอะไร เมื่อไร" : "Who did what, when"} />
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th className="whitespace-nowrap">{th ? "เวลา" : "Time"}</th>
                <th>{th ? "ผู้ใช้" : "User"}</th>
                <th>{th ? "การกระทำ" : "Action"}</th>
                <th>{th ? "ข้อมูล" : "Record"}</th>
                <th>{th ? "รายละเอียด" : "Detail"}</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => {
                const href = link(l.entity, l.entityId);
                return (
                  <tr key={String(l.id)}>
                    <td className="whitespace-nowrap text-xs text-slate-500">{fmtDateTime(l.createdAt, lang)}</td>
                    <td className="text-sm">{l.user ? `${l.user.displayName}` : "system"}</td>
                    <td><span className={`chip ${tone[l.action] ?? "bg-slate-100 text-slate-600"}`}>{l.action}</span></td>
                    <td className="text-sm">{href ? <Link href={href} className="text-brand-700 hover:underline">{l.entity} #{l.entityId}</Link> : `${l.entity}${l.entityId ? ` #${l.entityId}` : ""}`}</td>
                    <td className="max-w-md truncate font-mono text-xs text-slate-500">{l.detail ? JSON.stringify(l.detail) : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <Pagination page={page} pages={Math.ceil(total / PER)} lang={lang} hrefFor={(p) => `/admin/audit?page=${p}`} />
    </>
  );
}
