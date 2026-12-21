import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CalendarDays, FilePlus2, KeyRound, PartyPopper, UserRound } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { requireUser } from "@/lib/auth";
import { fmtDate, fmtDateTime } from "@/lib/utils";
import { Badge, Empty, PageHeader, SectionCard, StatusBadge } from "@/components/ui";
import { PasswordForm, ProfileForm } from "./AccountForms";

export const metadata: Metadata = { title: "ข้อมูลของฉัน" };

export default async function MePage({ searchParams }: { searchParams: Promise<{ welcome?: string; sent?: string }> }) {
  const user = await requireUser("/me");
  const [{ lang, t }, sp] = await Promise.all([getT(), searchParams]);
  const [meetings, contacts] = await Promise.all([
    prisma.meeting.findMany({ where: { createdById: user.id, deletedAt: null }, orderBy: { createdAt: "desc" }, select: { id: true, meetingName: true, meetingDate: true, status: true, reviewNote: true, createdAt: true } }),
    prisma.contact.findMany({ where: { createdById: user.id, deletedAt: null }, orderBy: { createdAt: "desc" }, select: { id: true, nameEn: true, nameTh: true, status: true, reviewNote: true, createdAt: true } }),
  ]);
  const th = lang === "th";

  return (
    <>
      <PageHeader
        eyebrow={`@${user.username} · ${t.roles[user.role]}`}
        title={th ? `สวัสดี ${user.displayName}` : `Hello, ${user.displayName}`}
        subtitle={th ? "ติดตามข้อมูลที่คุณส่ง และจัดการบัญชีผู้ใช้" : "Track your submissions and manage your account"}
        actions={
          <>
            <Link href="/submit/meeting" className="btn btn-primary"><FilePlus2 className="h-4 w-4" />{t.nav.submitMeeting}</Link>
            <Link href="/submit/contact" className="btn btn-secondary"><Building2 className="h-4 w-4" />{t.nav.submitContact}</Link>
          </>
        }
      />
      <div className="container-page mt-6 space-y-6">
        {(sp.welcome || sp.sent) && (
          <div className="flex items-start gap-3 rounded-2xl border border-moph-200 bg-moph-50 p-4 text-moph-800">
            <PartyPopper className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="text-sm">
              {sp.welcome
                ? th ? "สมัครสมาชิกสำเร็จ! เริ่มบันทึกการประชุมหรือลงทะเบียนหน่วยงานของคุณได้เลย" : "Welcome! You can now record meetings or register your organization."
                : user.role === "member"
                  ? th ? "ส่งข้อมูลเรียบร้อย ข้อมูลจะเผยแพร่หลังเจ้าหน้าที่ตรวจสอบ" : "Submitted. It will be published after staff review."
                  : th ? "บันทึกข้อมูลเรียบร้อย" : "Saved."}
            </div>
          </div>
        )}
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-6">
            <SectionCard title={`${th ? "การประชุมที่ฉันส่ง" : "My meetings"} (${meetings.length})`} icon={<CalendarDays className="h-5 w-5" />}>
              {meetings.length === 0 ? (
                <Empty title={t.common.noData}><Link href="/submit/meeting" className="text-brand-700 hover:underline">{t.nav.submitMeeting}</Link></Empty>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {meetings.map((m) => (
                    <li key={m.id} className="flex flex-wrap items-start gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <Link href={`/meetings/${m.id}`} className="font-medium text-slate-800 hover:text-brand-700">{m.meetingName}</Link>
                        <div className="text-xs text-slate-500">{fmtDate(m.meetingDate, lang)} · {th ? "ส่งเมื่อ" : "sent"} {fmtDateTime(m.createdAt, lang)}</div>
                        {m.status === "rejected" && m.reviewNote && <div className="mt-1 text-xs text-red-600">{m.reviewNote}</div>}
                      </div>
                      <StatusBadge status={m.status} lang={lang} />
                      {m.status !== "approved" && <Link href={`/submit/meeting?id=${m.id}`} className="btn btn-secondary btn-sm">{t.common.edit}</Link>}
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
            <SectionCard title={`${th ? "หน่วยงานที่ฉันลงทะเบียน" : "My organizations"} (${contacts.length})`} icon={<Building2 className="h-5 w-5" />}>
              {contacts.length === 0 ? (
                <Empty title={t.common.noData}><Link href="/submit/contact" className="text-brand-700 hover:underline">{t.nav.submitContact}</Link></Empty>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {contacts.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-start gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <Link href={`/network/${c.id}`} className="font-medium text-slate-800 hover:text-brand-700">{c.nameTh || c.nameEn}</Link>
                        <div className="text-xs text-slate-500">{th ? "ส่งเมื่อ" : "sent"} {fmtDateTime(c.createdAt, lang)}</div>
                        {c.status === "rejected" && c.reviewNote && <div className="mt-1 text-xs text-red-600">{c.reviewNote}</div>}
                      </div>
                      <StatusBadge status={c.status} lang={lang} />
                      <Link href={`/submit/contact?id=${c.id}`} className="btn btn-secondary btn-sm">{t.common.edit}</Link>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
          <div className="space-y-6">
            <SectionCard title={th ? "ข้อมูลบัญชี" : "Profile"} icon={<UserRound className="h-5 w-5" />}>
              <div className="mb-4 flex flex-wrap gap-2 text-xs"><Badge tone="brand">{user.email}</Badge></div>
              <ProfileForm user={user} th={th} />
            </SectionCard>
            <SectionCard title={th ? "เปลี่ยนรหัสผ่าน" : "Change password"} icon={<KeyRound className="h-5 w-5" />}>
              <PasswordForm th={th} />
            </SectionCard>
          </div>
        </div>
      </div>
    </>
  );
}
