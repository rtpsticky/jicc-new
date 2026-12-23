import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  FileText,
  ImageIcon,
  Landmark,
  Pencil,
  Tags as TagsIcon,
  Target,
  Users,
  ExternalLink,
  Paperclip,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { getUser, isStaff } from "@/lib/auth";
import { attachmentHref, driveThumb, meetingDetailInclude } from "@/lib/queries";
import { fmtDate, fmtDateTime, fmtNum, nm, otherText } from "@/lib/utils";
import { AreaTags, Badge, Dash, Field, OtherNote, SectionCard, StatusBadge, Tags } from "@/components/ui";
import { withBase } from "@/lib/base-path";

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const id = parseInt((await params).id, 10);
  const m = Number.isFinite(id) ? await prisma.meeting.findUnique({ where: { id }, select: { meetingName: true, status: true } }) : null;
  return { title: m?.status === "approved" ? m.meetingName : "การประชุม" };
}

export default async function MeetingDetail({ params }: P) {
  const id = parseInt((await params).id, 10);
  if (!Number.isFinite(id)) notFound();
  const [{ lang, t }, user, m] = await Promise.all([
    getT(),
    getUser(),
    prisma.meeting.findUnique({ where: { id }, include: meetingDetailInclude }),
  ]);
  if (!m || m.deletedAt) notFound();
  const staff = isStaff(user);
  const owner = !!user && m.createdById === user.id;
  if (m.status !== "approved" && !staff && !owner) notFound();
  const canEdit = staff || (owner && m.status !== "approved");
  const o = m.otherAnswers;
  const images = m.attachments.filter((a) => a.kind === "image");
  const files = m.attachments.filter((a) => a.kind === "conclusion_file");
  const th = lang === "th";

  return (
    <>
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_18rem_at_0%_0%,var(--color-brand-100),transparent),radial-gradient(30rem_14rem_at_100%_0%,var(--color-moph-50),transparent)]" />
        <div className="container-page relative py-8">
          <Link href="/meetings" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-700">
            <ArrowLeft className="h-4 w-4" /> {t.nav.meetings}
          </Link>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-4xl">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge tone="brand">{nm(m.meetingFormat, lang)}</Badge>
                <Badge tone="slate">{nm(m.meetingDuration, lang)}</Badge>
                {m.status !== "approved" && <StatusBadge status={m.status} lang={lang} />}
              </div>
              <h1 className="text-2xl font-semibold leading-snug text-slate-900 md:text-3xl">{m.meetingName}</h1>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-brand-500" />{fmtDate(m.meetingDate, lang)}</span>
                <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-brand-500" />{nm(m.meetingDuration, lang)}</span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-brand-500" />
                  {m.participantsNumber != null ? `${fmtNum(m.participantsNumber)} ${t.m.people}` : (otherText(o, "participants_number") ?? "-")}
                </span>
              </div>
            </div>
            {canEdit && (
              <Link href={`/submit/meeting?id=${m.id}`} className="btn btn-secondary shrink-0">
                <Pencil className="h-4 w-4" /> {t.common.edit}
              </Link>
            )}
          </div>
          {m.status === "rejected" && m.reviewNote && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <b>{th ? "เหตุผลที่ไม่อนุมัติ" : "Reason"}:</b> {m.reviewNote}
            </div>
          )}
        </div>
      </section>

      <div className="container-page mt-6 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <div className="space-y-6">
          <SectionCard title={t.m.objective} icon={<Target className="h-5 w-5" />}>
            <p className="prose-text">{m.objective}</p>
          </SectionCard>
          <SectionCard title={t.m.conclusion} icon={<FileText className="h-5 w-5" />}>
            {m.conclusion ? <p className="prose-text">{m.conclusion}</p> : <p className="text-slate-400">-</p>}
            {files.length > 0 && (
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {files.map((f, i) => (
                  <a
                    key={f.id}
                    href={attachmentHref(f)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-sm transition hover:border-brand-300 hover:bg-brand-50"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-100 text-brand-700"><Paperclip className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1 truncate text-slate-700">
                      {f.storageKey ? f.originalName : `${t.m.conclusionFile} ${i + 1}`}
                    </span>
                    <ExternalLink className="h-4 w-4 text-slate-400" />
                  </a>
                ))}
              </div>
            )}
          </SectionCard>

          {images.length > 0 && (
            <SectionCard title={t.m.images} icon={<ImageIcon className="h-5 w-5" />}>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {images.map((img) => {
                  const src = img.storageKey ? withBase(`/api/files/${img.id}`) : img.url ? driveThumb(img.url) : null;
                  return (
                    <a
                      key={img.id}
                      href={attachmentHref(img)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                    >
                      {src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover transition group-hover:scale-105" />
                      ) : (
                        <div className="grid h-full place-items-center text-slate-400"><ImageIcon className="h-8 w-8" /></div>
                      )}
                    </a>
                  );
                })}
              </div>
              {images.some((i) => !i.storageKey) && (
                <p className="hint mt-3">{th ? "รูปจาก Google Drive จะแสดงได้เมื่อไฟล์เปิดสิทธิ์ให้ทุกคนที่มีลิงก์ดูได้" : "Google Drive images display only if shared publicly."}</p>
              )}
            </SectionCard>
          )}

          {m.remark && (
            <SectionCard title={t.m.remark}>
              <p className="prose-text">{m.remark}</p>
            </SectionCard>
          )}
        </div>

        <aside className="space-y-6">
          <SectionCard title={th ? "ผู้จัดและผู้เข้าร่วม" : "Host & participants"} icon={<Landmark className="h-5 w-5" />}>
            <dl className="space-y-4">
              <Field label={t.m.organizerType}>
                {m.organizerType ? nm(m.organizerType, lang) : "-"}
                <OtherNote text={otherText(o, "organizer_type")} lang={lang} />
              </Field>
              <Field label={t.m.organizer}>
                {m.organizer ? (
                  m.organizer.contact && m.organizer.contact.status === "approved" && !m.organizer.contact.deletedAt ? (
                    <Link href={`/network/${m.organizer.contact.id}`} className="font-medium text-brand-700 hover:underline">{nm(m.organizer, lang)}</Link>
                  ) : (
                    nm(m.organizer, lang)
                  )
                ) : (
                  (m.organizerOther ?? "-")
                )}
              </Field>
              <Field label={t.m.participants}>
                <ul className="space-y-1.5">
                  {m.participants.map((p) => (
                    <li key={p.organizationId} className="flex items-start gap-2 text-sm">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" />
                      {p.organization.contact && p.organization.contact.status === "approved" && !p.organization.contact.deletedAt ? (
                        <Link href={`/network/${p.organization.contact.id}`} className="text-brand-700 hover:underline">{nm(p.organization, lang)}</Link>
                      ) : (
                        <span>{nm(p.organization, lang)}</span>
                      )}
                    </li>
                  ))}
                  {m.participantsNotSure && <li className="text-sm text-slate-500">• {t.m.notSure}</li>}
                  {m.participants.length === 0 && !m.participantsNotSure && !otherText(o, "participants") && <li className="text-slate-400">-</li>}
                </ul>
                <OtherNote text={otherText(o, "participants")} lang={lang} />
              </Field>
            </dl>
          </SectionCard>

          <SectionCard title={th ? "การจัดหมวด" : "Classification"} icon={<TagsIcon className="h-5 w-5" />}>
            <dl className="space-y-4">
              <Field label={t.m.area}>
                {m.workAreas.length ? <AreaTags areas={m.workAreas} lang={lang} /> : !otherText(o, "work_area") && <Dash />}
                <OtherNote text={otherText(o, "work_area")} lang={lang} />
              </Field>
              <Field label={t.m.targetGroup}>
                {m.targetGroups.length ? <Tags tone="blue" items={m.targetGroups.map((x) => nm(x.targetGroup, lang))} /> : !otherText(o, "target_group") && <Dash />}
                <OtherNote text={otherText(o, "target_group")} lang={lang} />
              </Field>
              <Field label={t.m.diseaseGroup}>
                {m.diseaseGroups.length ? <Tags tone="violet" items={m.diseaseGroups.map((x) => nm(x.diseaseGroup, lang))} /> : !otherText(o, "disease_group") && <Dash />}
                <OtherNote text={otherText(o, "disease_group")} lang={lang} />
              </Field>
              <Field label={t.m.scope}>
                {m.scopes.length ? <Tags tone="moph" items={m.scopes.map((x) => nm(x.scope, lang))} /> : !otherText(o, "scope") && <Dash />}
                <OtherNote text={otherText(o, "scope")} lang={lang} />
              </Field>
            </dl>
          </SectionCard>

          {staff && (
            <div className="card space-y-1 p-4 text-xs text-slate-500">
              <div>{th ? "ผู้ส่ง" : "Submitted by"}: {m.createdBy?.displayName ?? m.submittedByEmail ?? "-"}</div>
              <div>{th ? "ส่งเมื่อ" : "Submitted"}: {fmtDateTime(m.submittedAt ?? m.createdAt, lang)}</div>
              <div>{t.common.lastUpdated}: {fmtDateTime(m.updatedAt, lang)}</div>
              {m.reviewedBy && <div>{th ? "ตรวจโดย" : "Reviewed by"}: {m.reviewedBy.displayName}</div>}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
