import type { Metadata } from "next";
import { Building2, MapPinOff } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { getUser, isStaff } from "@/lib/auth";
import { getLookups } from "@/lib/lookups";
import { filtersToQuery, parseFilters, type SP } from "@/lib/filters";
import { networkDashboard } from "@/lib/dashboard";
import { fmtNum } from "@/lib/utils";
import { AreaTags, PageHeader, TypeBadge } from "@/components/ui";
import FilterBar from "@/components/FilterBar";
import DashboardTabs from "@/components/DashboardTabs";
import { ChartCard, HBar, LegendDot } from "@/components/Charts";
import MapView from "@/components/MapViewLazy";
import Link from "next/link";

export const metadata: Metadata = { title: "แดชบอร์ดเครือข่าย" };

export default async function NetworkDashboardPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [{ lang, t }, lk, user] = await Promise.all([getT(), getLookups(), getUser()]);
  const f = parseFilters(sp);
  const d = await networkDashboard(f, lang);
  const staff = isStaff(user);
  const rows = await prisma.contact.findMany({
    where: { id: { in: d.ids } },
    include: { organizationType: true, workAreas: { include: { workArea: true } }, persons: staff ? { where: { role: "primary" } } : false },
    orderBy: { nameEn: "asc" },
  });
  const th = lang === "th";
  const cc = { tableLabel: th ? "ดูเป็นตาราง" : "Table view", chartLabel: th ? "ดูเป็นกราฟ" : "Chart view" };
  const unit = th ? "แห่ง" : "orgs";
  const query = filtersToQuery(sp);

  return (
    <>
      <PageHeader eyebrow="Dashboard" title={t.nav.dashNetwork} subtitle={th ? "ภาพรวมหน่วยงานในเครือข่ายสาธารณสุขชายแดน" : "Overview of border health network organizations"}>
        <DashboardTabs active="network" labels={[t.nav.dashMeetings, t.nav.dashNetwork]} query={query} />
      </PageHeader>
      <div className="container-page mt-6 space-y-6">
        <FilterBar lookups={lk} lang={lang} mode="contact" />

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <div className="card col-span-2 flex items-center gap-4 p-5 md:col-span-1 lg:col-span-1">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white"><Building2 className="h-5 w-5" /></div>
            <div>
              <div className="text-3xl font-semibold text-slate-900">{fmtNum(d.total)}</div>
              <div className="text-xs text-slate-500">{th ? "หน่วยงานทั้งหมด" : "Organizations"}</div>
            </div>
          </div>
          {d.byType.map((x) => (
            <Link key={x.id} href={filtersToQuery(sp, { org_type: x.id })} className="card p-4 transition hover:border-brand-200">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: x.color }} />
                <span className="line-clamp-1">{x.name}</span>
              </div>
              <div className="mt-1 text-2xl font-semibold text-slate-900">{x.value}</div>
            </Link>
          ))}
        </div>

        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-100 px-5 py-4">
            <h3 className="font-semibold text-slate-800">{th ? "แผนที่หน่วยงาน" : "Organization map"}</h3>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
              {d.byType.map((x) => <LegendDot key={x.id} color={x.color} label={x.name} />)}
            </div>
            {d.noLocation > 0 && (
              <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-amber-700">
                <MapPinOff className="h-4 w-4" />
                {th ? `ยังไม่มีพิกัด ${d.noLocation} แห่ง` : `${d.noLocation} without location`}
              </span>
            )}
          </div>
          <div className="relative h-[440px]">
            <MapView points={d.points} fit />
            {d.points.length === 0 && (
              <div className="pointer-events-none absolute inset-0 z-[500] grid place-items-center">
                <div className="rounded-xl bg-white/95 px-5 py-3 text-center text-sm text-slate-600 shadow-lg">
                  {th ? "ยังไม่มีหน่วยงานที่ปักหมุดพิกัด — เจ้าหน้าที่เพิ่มพิกัดได้ในฟอร์มหน่วยงาน" : "No organizations have a location yet — staff can add one in the organization form"}
                </div>
              </div>
            )}
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard {...cc} title={th ? "ตามพื้นที่ทำงาน" : "By work area"} data={d.workArea} unit={unit} className="lg:row-span-2"
            legend={<><LegendDot color="var(--viz-thailand)" label={th ? "ประเทศไทย" : "Thailand"} /><LegendDot color="var(--viz-myanmar)" label={th ? "เมียนมา" : "Myanmar"} /></>}>
            <HBar data={d.workArea} unit={unit} />
          </ChartCard>
          <ChartCard {...cc} title={th ? "ประเด็นความร่วมมือ" : "Topics for collaboration"} data={d.topic} unit={unit}>
            <HBar data={d.topic} unit={unit} />
          </ChartCard>
          <ChartCard {...cc} title={th ? "ตามกลุ่มเป้าหมาย" : "By target group"} data={d.targetGroup} unit={unit}>
            <HBar data={d.targetGroup} unit={unit} />
          </ChartCard>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard {...cc} title={th ? "ตามหน้าที่และความรับผิดชอบ" : "By roles & responsibilities"} data={d.scope} unit={unit}>
            <HBar data={d.scope} unit={unit} />
          </ChartCard>
          <ChartCard {...cc} title={th ? "ตามกลุ่มโรค" : "By disease group"} data={d.diseaseGroup} unit={unit}>
            <HBar data={d.diseaseGroup} unit={unit} />
          </ChartCard>
        </div>
        <p className="text-xs text-slate-500">* {t.common.multiNote}</p>

        <section className="card overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4 font-semibold text-slate-800">{th ? "ตารางหน่วยงาน" : "Organizations"} ({rows.length})</div>
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="min-w-64">{th ? "ชื่อหน่วยงาน" : "Organization"}</th>
                  <th>{t.c.type}</th>
                  <th className="min-w-56">{t.c.workArea}</th>
                  {staff && <th className="min-w-56">{t.c.primary}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/network/${c.id}`} className="font-medium text-slate-800 hover:text-brand-700">{c.nameTh || c.nameEn}</Link>
                      {c.nameTh && <div className="text-xs text-slate-500">{c.nameEn}</div>}
                    </td>
                    <td><TypeBadge type={c.organizationType} lang={lang} /></td>
                    <td>
                      <AreaTags areas={c.workAreas} lang={lang} max={4} compact />
                    </td>
                    {staff && (
                      <td className="text-xs text-slate-600">
                        {"persons" in c && c.persons?.[0] ? (
                          <>
                            <div className="font-medium text-slate-700">{c.persons[0].nameTh || c.persons[0].nameEn}</div>
                            <div>{c.persons[0].phone}</div>
                            <div className="break-all">{c.persons[0].email}</div>
                          </>
                        ) : "-"}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
