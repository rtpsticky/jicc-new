import Link from "next/link";
import { ArrowRight, Building2, CalendarDays, ClipboardCheck, FilePlus2, MapPinOff, MessageSquareDashed, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { getUser, hasRole } from "@/lib/auth";
import { fmtDateTime } from "@/lib/utils";
import { StatCard } from "@/components/ui";
import AdminTitle from "./AdminTitle";

export default async function AdminHome() {
  const [{ lang, t }, user] = await Promise.all([getT(), getUser()]);
  const th = lang === "th";
  const live = { deletedAt: null };
  const [m, c, pm, pc, users, noLoc, otherM, otherC, logs] = await Promise.all([
    prisma.meeting.count({ where: { ...live, status: "approved" } }),
    prisma.contact.count({ where: { ...live, status: "approved" } }),
    prisma.meeting.count({ where: { ...live, status: "pending" } }),
    prisma.contact.count({ where: { ...live, status: "pending" } }),
    prisma.user.count({ where: { isActive: true } }),
    prisma.contact.count({ where: { ...live, status: "approved", latitude: null } }),
    prisma.meeting.findMany({ where: live, select: { otherAnswers: true } }),
    prisma.contact.findMany({ where: live, select: { otherAnswers: true } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { user: { select: { displayName: true } } } }),
  ]);
  const otherCount = [...otherM, ...otherC].filter((x) => Object.keys((x.otherAnswers as object) ?? {}).some((k) => k !== "participants_number")).length;
  const admin = hasRole(user, "admin");

  return (
    <>
      <AdminTitle
        title={th ? "ภาพรวมระบบ" : "Overview"}
        subtitle={th ? `ยินดีต้อนรับ ${user?.displayName}` : `Welcome, ${user?.displayName}`}
        actions={
          <>
            <Link href="/submit/meeting" className="btn btn-primary"><FilePlus2 className="h-4 w-4" />{t.nav.submitMeeting}</Link>
            <Link href="/submit/contact" className="btn btn-secondary"><Building2 className="h-4 w-4" />{t.nav.submitContact}</Link>
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={th ? "การประชุม (เผยแพร่)" : "Meetings (published)"} value={m} icon={<CalendarDays className="h-5 w-5" />} />
        <StatCard label={th ? "หน่วยงาน (เผยแพร่)" : "Organizations (published)"} value={c} icon={<Building2 className="h-5 w-5" />} tone="moph" />
        <StatCard label={th ? "รอตรวจ" : "Pending review"} value={pm + pc} icon={<ClipboardCheck className="h-5 w-5" />} tone="red" hint={`${pm} ${th ? "การประชุม" : "meetings"} · ${pc} ${th ? "หน่วยงาน" : "orgs"}`} />
        <StatCard label={th ? "ผู้ใช้ที่ใช้งาน" : "Active users"} value={users} icon={<Users className="h-5 w-5" />} tone="blue" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <div className="card p-5">
          <h2 className="font-semibold text-slate-800">{th ? "สิ่งที่ควรทำ" : "To do"}</h2>
          <ul className="mt-4 space-y-2">
            {[
              { show: pm + pc > 0, href: "/admin/review", icon: ClipboardCheck, text: th ? `ตรวจข้อมูลที่ส่งเข้ามา ${pm + pc} รายการ` : `Review ${pm + pc} submissions`, tone: "text-red-600 bg-red-50" },
              { show: noLoc > 0, href: "/admin/contacts?noloc=1", icon: MapPinOff, text: th ? `เพิ่มพิกัดหน่วยงาน ${noLoc} แห่ง เพื่อแสดงบนแผนที่` : `Add locations for ${noLoc} organizations`, tone: "text-amber-700 bg-amber-50" },
              { show: admin && otherCount > 0, href: "/admin/other-answers", icon: MessageSquareDashed, text: th ? `พิจารณาคำตอบ “อื่น ๆ” จาก ${otherCount} รายการ` : `Review “Other” answers on ${otherCount} records`, tone: "text-violet-700 bg-violet-50" },
            ]
              .filter((x) => x.show)
              .map((x) => (
                <li key={x.href}>
                  <Link href={x.href} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-brand-200 hover:bg-brand-50/40">
                    <span className={`grid h-9 w-9 place-items-center rounded-lg ${x.tone}`}><x.icon className="h-4 w-4" /></span>
                    <span className="flex-1 text-sm text-slate-700">{x.text}</span>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            {pm + pc === 0 && noLoc === 0 && <li className="text-sm text-slate-500">{th ? "ไม่มีงานค้าง 🎉" : "All caught up 🎉"}</li>}
          </ul>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">{th ? "กิจกรรมล่าสุด" : "Recent activity"}</h2>
            {admin && <Link href="/admin/audit" className="text-sm text-brand-700 hover:underline">{th ? "ทั้งหมด" : "All"}</Link>}
          </div>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {logs.map((l) => (
              <li key={String(l.id)} className="flex items-center gap-3 py-2.5">
                <span className="chip bg-slate-100 text-slate-600">{l.action}</span>
                <span className="flex-1 truncate text-slate-700">
                  {l.user?.displayName ?? "system"} · {l.entity} {l.entityId ? `#${l.entityId}` : ""}
                </span>
                <span className="shrink-0 text-xs text-slate-400">{fmtDateTime(l.createdAt, lang)}</span>
              </li>
            ))}
            {logs.length === 0 && <li className="py-3 text-slate-400">-</li>}
          </ul>
        </div>
      </div>
    </>
  );
}
