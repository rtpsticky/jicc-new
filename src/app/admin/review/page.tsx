import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CalendarDays, ExternalLink, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { fmtDate, fmtDateTime, nm } from "@/lib/utils";
import { AreaTags, Badge, Empty, TypeBadge } from "@/components/ui";
import AdminTitle from "../AdminTitle";
import { ReviewButtons } from "../RowActions";

export const metadata: Metadata = { title: "รอตรวจ" };

export default async function ReviewPage() {
  const { lang } = await getT();
  const th = lang === "th";
  const [meetings, contacts] = await Promise.all([
    prisma.meeting.findMany({
      where: { status: "pending", deletedAt: null },
      include: { createdBy: { select: { displayName: true, organization: true, email: true } }, organizer: true, meetingFormat: true, workAreas: { include: { workArea: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.contact.findMany({
      where: { status: "pending", deletedAt: null },
      include: { createdBy: { select: { displayName: true, organization: true, email: true } }, organizationType: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return (
    <>
      <AdminTitle title={th ? "ข้อมูลรอตรวจ" : "Review queue"} subtitle={th ? "ข้อมูลที่สมาชิกส่งเข้ามา จะเผยแพร่เมื่ออนุมัติ" : "Member submissions are published once approved"} />
      {meetings.length + contacts.length === 0 && <Empty title={th ? "ไม่มีข้อมูลรอตรวจ" : "Nothing to review"} />}
      <div className="space-y-8">
        {meetings.length > 0 && (
          <section>
            <h2 className="mb-3 flex items-center gap-2 font-semibold text-slate-800"><CalendarDays className="h-5 w-5 text-brand-600" />{th ? "การประชุม" : "Meetings"} ({meetings.length})</h2>
            <div className="space-y-3">
              {meetings.map((m) => (
                <div key={m.id} className="card flex flex-col gap-4 p-5 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{fmtDate(m.meetingDate, lang)}</span>
                      <Badge tone="slate">{nm(m.meetingFormat, lang)}</Badge>
                      <AreaTags areas={m.workAreas} lang={lang} max={4} compact />
                    </div>
                    <div className="mt-1.5 font-medium text-slate-800">{m.meetingName}</div>
                    <div className="text-sm text-slate-500">{th ? "ผู้จัด" : "Host"}: {m.organizer ? nm(m.organizer, lang) : m.organizerOther}</div>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{m.objective}</p>
                    <div className="mt-2 text-xs text-slate-400">
                      {th ? "ส่งโดย" : "By"} {m.createdBy?.displayName} ({m.createdBy?.organization ?? m.createdBy?.email}) · {fmtDateTime(m.createdAt, lang)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-start gap-2 lg:flex-col lg:items-end">
                    <div className="flex gap-2">
                      <Link href={`/meetings/${m.id}`} target="_blank" className="btn btn-ghost btn-sm"><ExternalLink className="h-3.5 w-3.5" />{th ? "ดู" : "View"}</Link>
                      <Link href={`/submit/meeting?id=${m.id}`} className="btn btn-ghost btn-sm"><Pencil className="h-3.5 w-3.5" />{th ? "แก้ไข" : "Edit"}</Link>
                    </div>
                    <ReviewButtons entity="meeting" id={m.id} th={th} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
        {contacts.length > 0 && (
          <section>
            <h2 className="mb-3 flex items-center gap-2 font-semibold text-slate-800"><Building2 className="h-5 w-5 text-brand-600" />{th ? "หน่วยงาน" : "Organizations"} ({contacts.length})</h2>
            <div className="space-y-3">
              {contacts.map((c) => (
                <div key={c.id} className="card flex flex-col gap-4 p-5 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1">
                    <TypeBadge type={c.organizationType} lang={lang} />
                    <div className="mt-1.5 font-medium text-slate-800">{c.nameTh || c.nameEn}</div>
                    {c.nameTh && <div className="text-sm text-slate-500">{c.nameEn}</div>}
                    {c.roleDetail && <p className="mt-2 line-clamp-2 text-sm text-slate-600">{c.roleDetail}</p>}
                    <div className="mt-2 text-xs text-slate-400">
                      {th ? "ส่งโดย" : "By"} {c.createdBy?.displayName} ({c.createdBy?.organization ?? c.createdBy?.email}) · {fmtDateTime(c.createdAt, lang)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-start gap-2 lg:flex-col lg:items-end">
                    <div className="flex gap-2">
                      <Link href={`/network/${c.id}`} target="_blank" className="btn btn-ghost btn-sm"><ExternalLink className="h-3.5 w-3.5" />{th ? "ดู" : "View"}</Link>
                      <Link href={`/submit/contact?id=${c.id}`} className="btn btn-ghost btn-sm"><Pencil className="h-3.5 w-3.5" />{th ? "แก้ไข" : "Edit"}</Link>
                    </div>
                    <ReviewButtons entity="contact" id={c.id} th={th} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
