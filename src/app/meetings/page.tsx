import type { Metadata } from "next";
import { Download, FilePlus2 } from "lucide-react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { getUser, isStaff } from "@/lib/auth";
import { getLookups } from "@/lib/lookups";
import { filtersToQuery, meetingWhere, parseFilters, type SP } from "@/lib/filters";
import { meetingListInclude } from "@/lib/queries";
import { PageHeader, Pagination } from "@/components/ui";
import FilterBar from "@/components/FilterBar";
import { MeetingTable } from "@/components/tables";
import { withBase } from "@/lib/base-path";

export const metadata: Metadata = { title: "การประชุม" };
const PER = 20;

export default async function MeetingsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [{ lang, t }, user, lk] = await Promise.all([getT(), getUser(), getLookups()]);
  const f = parseFilters(sp);
  const page = Math.max(1, parseInt(String(sp.page ?? "1"), 10) || 1);
  const sort = sp.sort === "old" ? "asc" : "desc";
  const where = meetingWhere(f);
  const [total, rows] = await Promise.all([
    prisma.meeting.count({ where }),
    prisma.meeting.findMany({ where, include: meetingListInclude, orderBy: [{ meetingDate: sort }, { id: "desc" }], skip: (page - 1) * PER, take: PER }),
  ]);
  const pages = Math.ceil(total / PER);

  return (
    <>
      <PageHeader
        eyebrow="Border Health Meetings"
        title={t.nav.meetings}
        subtitle={lang === "th" ? "การประชุมด้านสาธารณสุขชายแดนไทย–เมียนมา ที่หน่วยงานในเครือข่ายบันทึกไว้" : "Border health meetings recorded by network partners"}
        actions={
          <>
            {isStaff(user) && (
              <a href={withBase(`/api/export/meetings${filtersToQuery(sp)}`)} className="btn btn-secondary">
                <Download className="h-4 w-4" /> {t.common.export}
              </a>
            )}
            <Link href="/submit/meeting" className="btn btn-primary">
              <FilePlus2 className="h-4 w-4" /> {t.nav.submitMeeting}
            </Link>
          </>
        }
      />
      <div className="container-page mt-6 space-y-5">
        <FilterBar lookups={lk} lang={lang} mode="meeting" />
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-600">
            {t.common.total} <b className="text-slate-900">{total}</b> {t.common.results}
          </span>
          <div className="flex gap-1">
            <Link href={filtersToQuery(sp, { sort: undefined }) || "?"} className={`btn btn-sm ${sort === "desc" ? "btn-primary" : "btn-secondary"}`}>
              {lang === "th" ? "ใหม่ → เก่า" : "Newest"}
            </Link>
            <Link href={filtersToQuery(sp, { sort: "old" })} className={`btn btn-sm ${sort === "asc" ? "btn-primary" : "btn-secondary"}`}>
              {lang === "th" ? "เก่า → ใหม่" : "Oldest"}
            </Link>
          </div>
        </div>
        <MeetingTable rows={rows} lang={lang} />
        <Pagination page={page} pages={pages} lang={lang} hrefFor={(p) => filtersToQuery(sp, { page: p })} />
      </div>
    </>
  );
}
