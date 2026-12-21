import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CalendarDays } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { getLookups } from "@/lib/lookups";
import { contactWhere, filtersToQuery, meetingWhere, parseFilters, type SP } from "@/lib/filters";
import { contactListInclude, meetingListInclude } from "@/lib/queries";
import { PageHeader, Pagination } from "@/components/ui";
import FilterBar from "@/components/FilterBar";
import { ContactCards, MeetingCards } from "@/components/tables";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "ค้นหา" };
const PER = 15;

export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [{ lang, t }, lk] = await Promise.all([getT(), getLookups()]);
  const f = parseFilters(sp);
  const tab = sp.tab === "contacts" ? "contacts" : "meetings";
  const page = Math.max(1, parseInt(String(sp.page ?? "1"), 10) || 1);
  const mw = meetingWhere(f);
  const cw = contactWhere(f);
  const [nm, nc] = await Promise.all([prisma.meeting.count({ where: mw }), prisma.contact.count({ where: cw })]);
  const meetings =
    tab === "meetings"
      ? await prisma.meeting.findMany({ where: mw, include: meetingListInclude, orderBy: { meetingDate: "desc" }, skip: (page - 1) * PER, take: PER })
      : [];
  const contacts =
    tab === "contacts"
      ? await prisma.contact.findMany({ where: cw, include: contactListInclude, orderBy: { nameEn: "asc" }, skip: (page - 1) * PER, take: PER })
      : [];
  const th = lang === "th";

  return (
    <>
      <PageHeader
        eyebrow={th ? "ค้นหาข้ามทั้งสองชุดข้อมูล" : "Search across both datasets"}
        title={t.nav.search}
        subtitle={th ? "ตัวกรองภายในหมวดเดียวกันเป็นแบบ “หรือ” และข้ามหมวดเป็นแบบ “และ”" : "Options within a filter are combined with OR; different filters with AND"}
      />
      <div className="container-page mt-6 space-y-5">
        <FilterBar lookups={lk} lang={lang} mode="both" />
        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 sm:w-fit">
          {[
            { key: "meetings", label: t.nav.meetings, n: nm, icon: CalendarDays },
            { key: "contacts", label: t.nav.network, n: nc, icon: Building2 },
          ].map((x) => (
            <Link
              key={x.key}
              href={filtersToQuery(sp, { tab: x.key === "meetings" ? undefined : x.key })}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition sm:flex-none",
                tab === x.key ? "bg-brand-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50",
              )}
            >
              <x.icon className="h-4 w-4" />
              {x.label}
              <span className={cn("chip rounded-full tabular-nums", tab === x.key ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600")}>{x.n}</span>
            </Link>
          ))}
        </div>
        {tab === "meetings" ? <MeetingCards rows={meetings} lang={lang} /> : <ContactCards rows={contacts} lang={lang} />}
        <Pagination
          page={page}
          pages={Math.ceil((tab === "meetings" ? nm : nc) / PER)}
          lang={lang}
          hrefFor={(p) => filtersToQuery(sp, { page: p })}
        />
      </div>
    </>
  );
}
