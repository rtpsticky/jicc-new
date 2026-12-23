import type { Metadata } from "next";
import { CalendarDays, Landmark, MapPinned, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { getLookups } from "@/lib/lookups";
import { filtersToQuery, parseFilters, type SP } from "@/lib/filters";
import { meetingDashboard } from "@/lib/dashboard";
import { meetingListInclude } from "@/lib/queries";
import { fmtNum } from "@/lib/utils";
import { PageHeader, StatCard } from "@/components/ui";
import FilterBar from "@/components/FilterBar";
import DashboardTabs from "@/components/DashboardTabs";
import { ChartCard, HBar, LegendDot, VBar } from "@/components/Charts";
import { MeetingTable } from "@/components/tables";
import { withBase } from "@/lib/base-path";

export const metadata: Metadata = { title: "แดชบอร์ดการประชุม" };

export default async function MeetingDashboardPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [{ lang, t }, lk] = await Promise.all([getT(), getLookups()]);
  const f = parseFilters(sp);
  const d = await meetingDashboard(f, lang);
  const rows = await prisma.meeting.findMany({ where: { id: { in: d.ids } }, include: meetingListInclude, orderBy: { meetingDate: "desc" }, take: 15 });
  const th = lang === "th";
  const cc = { tableLabel: th ? "ดูเป็นตาราง" : "Table view", chartLabel: th ? "ดูเป็นกราฟ" : "Chart view" };
  const query = filtersToQuery(sp);
  const countryLegend = (
    <>
      <LegendDot color="var(--viz-thailand)" label={th ? "ประเทศไทย" : "Thailand"} />
      <LegendDot color="var(--viz-myanmar)" label={th ? "เมียนมา" : "Myanmar"} />
    </>
  );
  const unit = th ? "ครั้ง" : "meetings";

  return (
    <>
      <PageHeader
        eyebrow="Dashboard"
        title={t.nav.dashMeetings}
        subtitle={th ? "สรุปการประชุมด้านสาธารณสุขชายแดน เปลี่ยนตามตัวกรองด้านล่าง" : "Summary of border health meetings — updates with the filters below"}
      >
        <DashboardTabs active="meetings" labels={[t.nav.dashMeetings, t.nav.dashNetwork]} query={query} />
      </PageHeader>
      <div className="container-page mt-6 space-y-6">
        <FilterBar lookups={lk} lang={lang} mode="meeting" />

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label={th ? "จำนวนการประชุม" : "Meetings"} value={fmtNum(d.total)} icon={<CalendarDays className="h-5 w-5" />} />
          <StatCard label={th ? "ผู้เข้าร่วมรวม" : "Total participants"} value={fmtNum(d.participants)} icon={<Users className="h-5 w-5" />} tone="moph" hint={th ? "จากรายการที่ระบุจำนวน" : "Where reported"} />
          <StatCard label={th ? "หน่วยงานผู้จัด" : "Host organizations"} value={fmtNum(d.organizers)} icon={<Landmark className="h-5 w-5" />} tone="blue" />
          <StatCard label={th ? "พื้นที่ที่เกี่ยวข้อง" : "Areas"} value={fmtNum(d.areas)} icon={<MapPinned className="h-5 w-5" />} tone="red" />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard {...cc} title={th ? "จำนวนการประชุมรายปี" : "Meetings per year"} subtitle={th ? "ตามปีที่ประชุม (พ.ศ.)" : "By meeting year"} data={d.perYear} unit={unit}>
            <VBar data={d.perYear} unit={unit} />
          </ChartCard>
          <ChartCard {...cc} title={th ? "ผู้เข้าร่วมประชุมรวมรายปี" : "Participants per year"} subtitle={th ? "รวมจำนวนผู้เข้าร่วมที่ระบุ" : "Sum of reported participants"} data={d.participantsPerYear} unit={th ? "คน" : "people"}>
            <VBar data={d.participantsPerYear.map((x) => ({ ...x, color: "#0E8A59" }))} unit={th ? "คน" : "people"} />
          </ChartCard>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard {...cc} title={th ? "ตามพื้นที่" : "By area"} subtitle={t.common.multiNote} data={d.workArea} unit={unit} legend={countryLegend} className="lg:row-span-2">
            <HBar data={d.workArea} unit={unit} />
          </ChartCard>
          <ChartCard {...cc} title={th ? "รูปแบบการประชุม" : "Meeting format"} data={d.format} unit={unit}>
            <HBar data={d.format} unit={unit} />
          </ChartCard>
          <ChartCard {...cc} title={th ? "ผู้จัดที่จัดบ่อย (10 อันดับ)" : "Top 10 hosts"} data={d.topOrganizers} unit={unit}>
            <HBar data={d.topOrganizers} unit={unit} />
          </ChartCard>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <ChartCard {...cc} title={th ? "ตามกลุ่มเป้าหมาย" : "By target group"} data={d.targetGroup} unit={unit}>
            <HBar data={d.targetGroup} unit={unit} />
          </ChartCard>
          <ChartCard {...cc} title={th ? "ตามกลุ่มโรค" : "By disease group"} data={d.diseaseGroup} unit={unit}>
            <HBar data={d.diseaseGroup} unit={unit} />
          </ChartCard>
          <ChartCard {...cc} title={th ? "ตามขอบเขตงาน" : "By scope"} data={d.scope} unit={unit}>
            <HBar data={d.scope} unit={unit} />
          </ChartCard>
        </div>
        <p className="text-xs text-slate-500">* {t.common.multiNote}</p>

        <div>
          <h2 className="mb-3 text-lg font-semibold text-slate-900">
            {th ? "การประชุมตามตัวกรอง" : "Filtered meetings"} <span className="text-sm font-normal text-slate-500">({d.total})</span>
          </h2>
          <MeetingTable rows={rows} lang={lang} />
          {d.total > rows.length && (
            <div className="mt-3 text-center">
              <a href={withBase(`/meetings${query}`)} className="btn btn-secondary">{th ? `ดูทั้งหมด ${d.total} รายการ` : `View all ${d.total}`}</a>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
