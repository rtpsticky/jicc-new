import Link from "next/link";
import type { Prisma } from "@prisma/client";
import type { ReactNode } from "react";
import { ArrowRight, CalendarDays, Clock, Landmark, Users } from "lucide-react";
import { contactListInclude, meetingListInclude } from "@/lib/queries";
import { dicts } from "@/lib/dict";
import { fmtDate, fmtNum, nm, type Lang } from "@/lib/utils";
import HoverCard from "./HoverCard";
import { AreaTags, Badge, CountryLegend, Empty, StatusBadge, Tags, TypeBadge } from "./ui";

type MeetingRow = Prisma.MeetingGetPayload<{ include: typeof meetingListInclude }>;
type ContactRow = Prisma.ContactGetPayload<{ include: typeof contactListInclude }>;

/* ---------- การ์ดสรุปเมื่อชี้เมาส์ ---------- */

function PreviewRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-[11px] font-medium text-slate-400">{label}</div>
      {children}
    </div>
  );
}

function MeetingPreview({ m, lang }: { m: MeetingRow; lang: Lang }) {
  const t = dicts[lang];
  const th = lang === "th";
  return (
    <div className="space-y-3">
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5 text-brand-500" />{fmtDate(m.meetingDate, lang)}</span>
          {m.meetingDuration && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-brand-500" />{nm(m.meetingDuration, lang)}</span>}
          {m.participantsNumber != null && (
            <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5 text-brand-500" />{fmtNum(m.participantsNumber)} {t.m.people}</span>
          )}
        </div>
        <div className="mt-1.5 font-semibold leading-snug text-slate-900">{m.meetingName}</div>
        <div className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
          <Landmark className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {m.organizer ? nm(m.organizer, lang) : (m.organizerOther ?? "-")}
            {m.organizerType && <span className="text-slate-400"> · {nm(m.organizerType, lang)}</span>}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Badge tone="slate">{nm(m.meetingFormat, lang)}</Badge>
        {m.status !== "approved" && <StatusBadge status={m.status} lang={lang} />}
      </div>
      {m.objective && (
        <PreviewRow label={th ? "วัตถุประสงค์" : "Objective"}>
          <p className="line-clamp-4 whitespace-pre-line text-[13px] leading-relaxed text-slate-600">{m.objective}</p>
        </PreviewRow>
      )}
      {m.workAreas.length > 0 && (
        <PreviewRow label={t.m.area}>
          <AreaTags areas={m.workAreas} lang={lang} />
        </PreviewRow>
      )}
      {m.targetGroups.length > 0 && (
        <PreviewRow label={t.m.targetGroup}>
          <Tags tone="blue" items={m.targetGroups.map((x) => nm(x.targetGroup, lang))} />
        </PreviewRow>
      )}
      {m.diseaseGroups.length > 0 && (
        <PreviewRow label={t.m.diseaseGroup}>
          <Tags tone="violet" items={m.diseaseGroups.map((x) => nm(x.diseaseGroup, lang))} />
        </PreviewRow>
      )}
      {m.scopes.length > 0 && (
        <PreviewRow label={t.m.scope}>
          <Tags tone="moph" items={m.scopes.map((x) => nm(x.scope, lang))} />
        </PreviewRow>
      )}
      <div className="flex items-center gap-1 border-t border-slate-100 pt-2.5 text-xs font-medium text-brand-700">
        {th ? "คลิกเพื่อดูรายละเอียดทั้งหมด" : "Click for full details"} <ArrowRight className="h-3.5 w-3.5" />
      </div>
    </div>
  );
}

function ContactPreview({ c, lang }: { c: ContactRow; lang: Lang }) {
  const t = dicts[lang];
  const th = lang === "th";
  const abbr = [c.abbrTh, c.abbrEn].filter(Boolean).join(" · ");
  return (
    <div className="space-y-3">
      <div>
        <div className="font-semibold leading-snug text-slate-900">{c.nameTh || c.nameEn}</div>
        {c.nameTh && <div className="mt-0.5 text-xs text-slate-500">{c.nameEn}</div>}
        {abbr && <div className="mt-0.5 text-xs font-medium text-brand-600">{abbr}</div>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <TypeBadge type={c.organizationType} lang={lang} />
        {c.status !== "approved" && <StatusBadge status={c.status} lang={lang} />}
      </div>
      {c.roleDetail && (
        <PreviewRow label={th ? "การดำเนินงานของหน่วยงาน" : "About"}>
          <p className="line-clamp-4 whitespace-pre-line text-[13px] leading-relaxed text-slate-600">{c.roleDetail}</p>
        </PreviewRow>
      )}
      {c.workAreas.length > 0 && (
        <PreviewRow label={t.c.workArea}>
          <AreaTags areas={c.workAreas} lang={lang} />
        </PreviewRow>
      )}
      {c.targetGroups.length > 0 && (
        <PreviewRow label={t.m.targetGroup}>
          <Tags tone="blue" items={c.targetGroups.map((x) => nm(x.targetGroup, lang))} />
        </PreviewRow>
      )}
      {c.scopes.length > 0 && (
        <PreviewRow label={t.c.roles}>
          <Tags tone="moph" items={c.scopes.map((x) => nm(x.scope, lang))} />
        </PreviewRow>
      )}
      <div className="flex items-center gap-1 border-t border-slate-100 pt-2.5 text-xs font-medium text-brand-700">
        {th ? "คลิกเพื่อดูรายละเอียดทั้งหมด" : "Click for full details"} <ArrowRight className="h-3.5 w-3.5" />
      </div>
    </div>
  );
}

export function MeetingTable({
  rows,
  lang,
  hrefBase = "/meetings",
  showStatus,
}: {
  rows: MeetingRow[];
  lang: Lang;
  hrefBase?: string;
  showStatus?: boolean;
}) {
  const t = dicts[lang];
  if (!rows.length) return <Empty title={t.common.noData} />;
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th className="min-w-80">{t.m.name}</th>
              <th>{t.m.date}</th>
              <th className="min-w-44">{t.m.organizer}</th>
              <th>{t.m.format}</th>
              <th className="th-num">{lang === "th" ? "ผู้เข้าร่วม" : "Participants"}</th>
              <th className="min-w-60">
                <span className="flex items-center justify-between gap-3">{t.m.area}<CountryLegend lang={lang} /></span>
              </th>
              {showStatus && <th>{lang === "th" ? "สถานะ" : "Status"}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td>
                  <HoverCard content={<MeetingPreview m={m} lang={lang} />} width="lg" placement="right-start">
                    <Link href={`${hrefBase}/${m.id}`} className="line-clamp-2 font-medium leading-snug text-slate-800 hover:text-brand-700">
                      {m.meetingName}
                    </Link>
                  </HoverCard>
                  <Tags
                    lang={lang}
                    className="mt-2"
                    tone="violet"
                    max={2}
                    items={m.diseaseGroups.map((d) => nm(d.diseaseGroup, lang))}
                  />
                </td>
                <td className="whitespace-nowrap tabular-nums text-slate-600">{fmtDate(m.meetingDate, lang)}</td>
                <td className="text-slate-600">
                  <span className="line-clamp-2">{m.organizer ? nm(m.organizer, lang) : (m.organizerOther ?? "-")}</span>
                </td>
                <td>
                  <Badge tone="slate">{nm(m.meetingFormat, lang)}</Badge>
                </td>
                <td className="th-num font-medium text-slate-700">{fmtNum(m.participantsNumber)}</td>
                <td>
                  <AreaTags areas={m.workAreas} lang={lang} max={3} compact />
                </td>
                {showStatus && (
                  <td>
                    <StatusBadge status={m.status} lang={lang} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MeetingCards({ rows, lang }: { rows: MeetingRow[]; lang: Lang }) {
  const t = dicts[lang];
  if (!rows.length) return <Empty title={t.common.noData} />;
  return (
    <div className="grid gap-3">
      {rows.map((m) => (
        <Link key={m.id} href={`/meetings/${m.id}`} className="card group block p-4 transition hover:border-brand-200 hover:shadow-md">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5 text-brand-500" />{fmtDate(m.meetingDate, lang)}</span>
            {m.participantsNumber != null && (
              <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5 text-brand-500" />{fmtNum(m.participantsNumber)} {t.m.people}</span>
            )}
            <Badge tone="slate">{nm(m.meetingFormat, lang)}</Badge>
          </div>
          <HoverCard content={<MeetingPreview m={m} lang={lang} />} width="lg" className="mt-1.5 block">
            <span className="font-medium text-slate-800 group-hover:text-brand-700">{m.meetingName}</span>
          </HoverCard>
          <div className="mt-0.5 text-sm text-slate-500">{m.organizer ? nm(m.organizer, lang) : m.organizerOther}</div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <AreaTags areas={m.workAreas} lang={lang} max={4} compact />
            {m.diseaseGroups.length > 0 && m.workAreas.length > 0 && <span className="mx-0.5 h-4 w-px bg-slate-200" />}
            <Tags lang={lang} tone="violet" max={2} items={m.diseaseGroups.map((d) => nm(d.diseaseGroup, lang))} />
          </div>
        </Link>
      ))}
    </div>
  );
}

export function ContactCards({ rows, lang, hrefBase = "/network", showStatus }: { rows: ContactRow[]; lang: Lang; hrefBase?: string; showStatus?: boolean }) {
  const t = dicts[lang];
  if (!rows.length) return <Empty title={t.common.noData} />;
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {rows.map((c) => {
        const primary = lang === "th" ? c.nameTh || c.nameEn : c.nameEn;
        const secondary = lang === "th" ? (c.nameTh ? c.nameEn : null) : c.nameTh;
        const abbr = lang === "th" ? c.abbrTh || c.abbrEn : c.abbrEn || c.abbrTh;
        return (
          <Link key={c.id} href={`${hrefBase}/${c.id}`} className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg">
            <div className="flex items-start gap-3">
              <div
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-sm font-semibold text-white shadow-sm"
                style={{ background: c.organizationType.mapColor ?? "#2593a8" }}
              >
                {(c.abbrEn || c.nameEn).replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase() || "•"}
              </div>
              <div className="min-w-0">
                <HoverCard content={<ContactPreview c={c} lang={lang} />} width="lg" className="block">
                  <span className="font-medium leading-snug text-slate-800 group-hover:text-brand-700">{primary}</span>
                </HoverCard>
                {secondary && <div className="truncate text-xs text-slate-500">{secondary}</div>}
                {abbr && <div className="mt-0.5 text-xs font-medium text-brand-600">{abbr}</div>}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <TypeBadge type={c.organizationType} lang={lang} />
              {showStatus && <StatusBadge status={c.status} lang={lang} />}
            </div>
            {c.workAreas.length > 0 && (
              <div className="mt-auto pt-4">
                <AreaTags areas={c.workAreas} lang={lang} max={4} compact className="border-t border-slate-100 pt-3" />
              </div>
            )}
          </Link>
        );
      })}
    </div>
  );
}
