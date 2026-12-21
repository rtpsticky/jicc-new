import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Globe, Handshake, Lock, Mail, MapPin, Pencil, Phone, Tags as TagsIcon, UserRound, Info, CalendarDays, MessageCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { getUser, isStaff } from "@/lib/auth";
import { contactDetailInclude, meetingListInclude } from "@/lib/queries";
import { fmtDate, fmtDateTime, nm, otherText } from "@/lib/utils";
import { AreaTags, Badge, Dash, Field, OtherNote, SectionCard, StatusBadge, Tags, TypeBadge } from "@/components/ui";
import MapView from "@/components/MapViewLazy";

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const id = parseInt((await params).id, 10);
  const c = Number.isFinite(id) ? await prisma.contact.findUnique({ where: { id }, select: { nameEn: true, nameTh: true, status: true } }) : null;
  return { title: c?.status === "approved" ? c.nameTh || c.nameEn : "หน่วยงาน" };
}

const website = (w: string) => (/^https?:\/\//.test(w) ? w : `https://${w}`);

export default async function ContactDetailPage({ params }: P) {
  const id = parseInt((await params).id, 10);
  if (!Number.isFinite(id)) notFound();
  const [{ lang, t }, user, c] = await Promise.all([getT(), getUser(), prisma.contact.findUnique({ where: { id }, include: contactDetailInclude })]);
  if (!c || c.deletedAt) notFound();
  const staff = isStaff(user);
  const owner = !!user && c.createdById === user.id;
  if (c.status !== "approved" && !staff && !owner) notFound();
  const canEdit = staff || owner;
  const canSeePersons = staff || owner;
  const o = c.otherAnswers;
  const th = lang === "th";

  const orgIds = c.organizations.map((x) => x.id);
  const meetings = orgIds.length
    ? await prisma.meeting.findMany({
        where: {
          status: "approved",
          deletedAt: null,
          OR: [{ organizerId: { in: orgIds } }, { participants: { some: { organizationId: { in: orgIds } } } }],
        },
        include: meetingListInclude,
        orderBy: { meetingDate: "desc" },
        take: 30,
      })
    : [];

  const title = th ? c.nameTh || c.nameEn : c.nameEn;
  const sub = th ? (c.nameTh ? c.nameEn : null) : c.nameTh;
  const lat = c.latitude ? Number(c.latitude) : null;
  const lng = c.longitude ? Number(c.longitude) : null;

  return (
    <>
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_18rem_at_0%_0%,var(--color-moph-50),transparent),radial-gradient(30rem_14rem_at_100%_0%,var(--color-brand-100),transparent)]" />
        <div className="container-page relative py-8">
          <Link href="/network" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-700">
            <ArrowLeft className="h-4 w-4" /> {t.nav.network}
          </Link>
          <div className="flex flex-col gap-4 md:flex-row md:items-start">
            <div
              className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-lg font-semibold text-white shadow-md"
              style={{ background: c.organizationType.mapColor ?? "#2593a8" }}
            >
              {(c.abbrEn || c.nameEn).replace(/[^A-Za-z0-9]/g, "").slice(0, 4).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <TypeBadge type={c.organizationType} lang={lang} />
                {[c.abbrTh, c.abbrEn].filter(Boolean).map((a) => <Badge key={a} tone="brand">{a}</Badge>)}
                {c.status !== "approved" && <StatusBadge status={c.status} lang={lang} />}
              </div>
              <h1 className="text-2xl font-semibold leading-snug text-slate-900 md:text-3xl">{title}</h1>
              {sub && <div className="mt-1 text-slate-500">{sub}</div>}
              <OtherNote text={otherText(o, "organization_type")} lang={lang} />
            </div>
            {canEdit && (
              <Link href={`/submit/contact?id=${c.id}`} className="btn btn-secondary shrink-0">
                <Pencil className="h-4 w-4" /> {t.common.edit}
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="container-page mt-6 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <div className="space-y-6">
          {c.roleDetail && (
            <SectionCard title={t.c.roleDetail} icon={<Info className="h-5 w-5" />}>
              <p className="prose-text">{c.roleDetail}</p>
            </SectionCard>
          )}
          <SectionCard title={th ? "พื้นที่และกลุ่มงาน" : "Areas & focus"} icon={<TagsIcon className="h-5 w-5" />}>
            <dl className="grid gap-5 sm:grid-cols-2">
              <Field label={t.c.workArea} full>
                {c.workAreas.length ? <AreaTags areas={c.workAreas} lang={lang} /> : !otherText(o, "work_area") && <Dash />}
                <OtherNote text={otherText(o, "work_area")} lang={lang} />
              </Field>
              <Field label={t.m.targetGroup}>
                {c.targetGroups.length ? <Tags tone="blue" items={c.targetGroups.map((x) => nm(x.targetGroup, lang))} /> : !otherText(o, "target_group") && <Dash />}
                <OtherNote text={otherText(o, "target_group")} lang={lang} />
              </Field>
              <Field label={t.m.diseaseGroup}>
                {c.diseaseGroups.length ? <Tags tone="violet" items={c.diseaseGroups.map((x) => nm(x.diseaseGroup, lang))} /> : !otherText(o, "disease_group") && <Dash />}
                <OtherNote text={otherText(o, "disease_group")} lang={lang} />
              </Field>
              <Field label={t.c.roles} full>
                {c.scopes.length ? <Tags tone="moph" items={c.scopes.map((x) => nm(x.scope, lang))} /> : !otherText(o, "scope") && <Dash />}
                <OtherNote text={otherText(o, "scope")} lang={lang} />
              </Field>
            </dl>
          </SectionCard>

          <SectionCard title={th ? "ความร่วมมือ" : "Collaboration"} icon={<Handshake className="h-5 w-5" />}>
            <dl className="space-y-5">
              <Field label={t.c.topic}>
                {c.topics.length ? <Tags tone="brand" items={c.topics.map((x) => nm(x.topic, lang))} /> : !otherText(o, "topic") && <Dash />}
                <OtherNote text={otherText(o, "topic")} lang={lang} />
              </Field>
              <Field label={t.c.wantGovHelp}>{c.wantGovHelp ? <p className="prose-text">{c.wantGovHelp}</p> : null}</Field>
              <Field label={t.c.wantToSupportGov}>{c.wantToSupportGov ? <p className="prose-text">{c.wantToSupportGov}</p> : null}</Field>
            </dl>
          </SectionCard>

          {meetings.length > 0 && (
            <SectionCard title={`${t.c.meetingsLinked} (${meetings.length})`} icon={<CalendarDays className="h-5 w-5" />}>
              <ul className="divide-y divide-slate-100">
                {meetings.map((m) => (
                  <li key={m.id} className="py-2.5">
                    <Link href={`/meetings/${m.id}`} className="group flex items-start gap-3">
                      <span className="w-24 shrink-0 text-xs text-slate-500">{fmtDate(m.meetingDate, lang)}</span>
                      <span className="text-sm text-slate-700 group-hover:text-brand-700">{m.meetingName}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}
        </div>

        <aside className="space-y-6">
          <SectionCard title={th ? "ติดต่อหน่วยงาน" : "Contact"} icon={<Phone className="h-5 w-5" />}>
            <ul className="space-y-3 text-sm">
              {c.address && <li className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><span className="prose-text">{c.address}</span></li>}
              {c.phone && <li className="flex gap-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />{c.phone}</li>}
              {c.email && <li className="flex gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><a className="break-all text-brand-700 hover:underline" href={`mailto:${c.email}`}>{c.email}</a></li>}
              {c.website && <li className="flex gap-3"><Globe className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><a className="break-all text-brand-700 hover:underline" href={website(c.website)} target="_blank" rel="noopener noreferrer">{c.website}</a></li>}
              <li className="flex gap-3 text-slate-500">
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                {t.c.invite}: {c.inviteMechanisms.map((x) => nm(x.inviteMechanism, lang)).join(", ") || "-"}
              </li>
            </ul>
            {lat != null && lng != null && (
              <div className="mt-4 h-52 overflow-hidden rounded-xl border border-slate-200">
                <MapView points={[{ id: c.id, lat, lng, title, color: c.organizationType.mapColor ?? "#2593a8" }]} zoom={11} />
              </div>
            )}
          </SectionCard>

          <SectionCard title={th ? "ผู้ประสานงาน" : "Coordinators"} icon={<UserRound className="h-5 w-5" />}>
            {canSeePersons ? (
              <div className="space-y-4">
                {c.persons.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-3.5">
                    <div className="mb-1 text-xs font-medium text-brand-600">{p.role === "primary" ? t.c.primary : t.c.secondary}</div>
                    <div className="font-medium text-slate-800">{p.nameTh || p.nameEn || "-"}</div>
                    {p.nameTh && p.nameEn && <div className="text-xs text-slate-500">{p.nameEn}</div>}
                    <div className="mt-2 space-y-1 text-sm text-slate-600">
                      {p.phone && <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-slate-400" />{p.phone}</div>}
                      {p.email && <div className="flex items-center gap-2 break-all"><Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />{p.email}</div>}
                      {p.lineId && <div className="flex items-center gap-2"><MessageCircle className="h-3.5 w-3.5 text-slate-400" />LINE: {p.lineId}</div>}
                    </div>
                  </div>
                ))}
                {c.persons.length === 0 && <p className="text-sm text-slate-400">-</p>}
              </div>
            ) : (
              <div className="flex gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                <Lock className="h-5 w-5 shrink-0 text-slate-400" />
                <div>
                  {t.c.privateNote}
                  {!user && (
                    <div className="mt-2">
                      <Link href={`/login?next=/network/${c.id}`} className="font-medium text-brand-700 hover:underline">{t.nav.login}</Link>
                    </div>
                  )}
                </div>
              </div>
            )}
          </SectionCard>

          {staff && (
            <div className="card space-y-1 p-4 text-xs text-slate-500">
              <div>{th ? "ฟอร์มรุ่น" : "Form version"}: {c.formVersion ?? "-"}</div>
              <div>{th ? "ส่งเมื่อ" : "Submitted"}: {fmtDateTime(c.submittedAt ?? c.createdAt, lang)}</div>
              <div>{t.common.lastUpdated}: {fmtDateTime(c.updatedAt, lang)}</div>
              {c.createdBy && <div>{th ? "ผู้ส่ง" : "Submitted by"}: {c.createdBy.displayName}</div>}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
