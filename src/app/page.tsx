import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2, CalendarDays, MapPinned, Users, BarChart3, Network, FilePlus2, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { getUser } from "@/lib/auth";
import { fmtDate, fmtNum, nm } from "@/lib/utils";
import { meetingListInclude } from "@/lib/queries";
import { AreaTags, Badge } from "@/components/ui";
import { withBase } from "@/lib/base-path";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const [{ lang, t }, user, sp] = await Promise.all([getT(), getUser(), searchParams]);
  const approved = { status: "approved" as const, deletedAt: null };
  const [nMeetings, nContacts, participants, areas, recent, byCountry] = await Promise.all([
    prisma.meeting.count({ where: approved }),
    prisma.contact.count({ where: approved }),
    prisma.meeting.aggregate({ where: approved, _sum: { participantsNumber: true } }),
    prisma.workArea.count({ where: { OR: [{ meetings: { some: { meeting: approved } } }, { contacts: { some: { contact: approved } } }] } }),
    prisma.meeting.findMany({ where: approved, include: meetingListInclude, orderBy: { meetingDate: "desc" }, take: 6 }),
    prisma.workArea.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, nameEn: true, nameTh: true, country: true, _count: { select: { meetings: { where: { meeting: approved } }, contacts: { where: { contact: approved } } } } },
    }),
  ]);
  const topAreas = byCountry
    .map((a) => ({ ...a, total: a._count.meetings + a._count.contacts }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);
  const th = lang === "th";

  return (
    <>
      {sp.denied && (
        <div className="bg-amber-50 py-2 text-center text-sm text-amber-800">
          {th ? "บัญชีของคุณไม่มีสิทธิ์เข้าถึงหน้านั้น" : "Your account cannot access that page"}
        </div>
      )}
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-moph-900 text-white">
        <div className="pointer-events-none absolute inset-0 opacity-40 [background:radial-gradient(40rem_24rem_at_85%_10%,rgba(67,172,195,0.55),transparent),radial-gradient(30rem_20rem_at_0%_100%,rgba(16,163,106,0.45),transparent)]" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.8)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.8)_1px,transparent_1px)] [background-size:44px_44px]" />
        <div className="container-page relative grid items-center gap-10 py-14 md:py-20 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-brand-100 backdrop-blur">
              <span className="flex h-2 w-3 overflow-hidden rounded-[2px]">
                <span className="w-1 bg-flag-red" />
                <span className="w-1 bg-white" />
                <span className="w-1 bg-flag-blue" />
              </span>
              Thailand – Myanmar Joint Border Health
            </div>
            <h1 className="text-3xl font-semibold leading-tight tracking-tight md:text-5xl md:leading-[1.15]">
              {th ? (
                <>
                  ฐานข้อมูลความร่วมมือ
                  <br />
                  <span className="bg-gradient-to-r from-brand-200 to-moph-200 bg-clip-text text-transparent">สาธารณสุขชายแดน</span>
                </>
              ) : (
                <>
                  Border Health
                  <br />
                  <span className="bg-gradient-to-r from-brand-200 to-moph-200 bg-clip-text text-transparent">Cooperation Database</span>
                </>
              )}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-brand-100/90 md:text-lg">
              {th
                ? "รวบรวมข้อมูลการประชุมและเครือข่ายหน่วยงานด้านสาธารณสุขชายแดนไทย–เมียนมา ค้นหาได้ตามพื้นที่ กลุ่มเป้าหมาย กลุ่มโรค และขอบเขตงาน"
                : "Meetings and partner organizations working on Thailand–Myanmar border health — searchable by area, target group, disease group and scope of work."}
            </p>
            <form action="/search" className="mt-8 flex max-w-xl gap-2 rounded-2xl bg-white/95 p-1.5 shadow-2xl shadow-brand-950/30">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input name="q" placeholder={t.f.keywordPh} className="h-12 w-full rounded-xl bg-transparent pl-11 pr-3 text-slate-800 outline-none placeholder:text-slate-400" />
              </div>
              <button className="btn btn-primary h-12 px-6">{t.f.apply}</button>
            </form>
            <div className="mt-6 flex flex-wrap gap-3 text-sm">
              <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-brand-100 hover:text-white">
                <BarChart3 className="h-4 w-4" /> {t.nav.dashMeetings}
              </Link>
              <span className="text-white/30">•</span>
              <Link href="/dashboard/network" className="inline-flex items-center gap-1.5 text-brand-100 hover:text-white">
                <Network className="h-4 w-4" /> {t.nav.dashNetwork}
              </Link>
            </div>
          </div>
          <div className="relative mx-auto hidden w-full max-w-sm lg:block">
            <div className="absolute -inset-6 rounded-[2.5rem] bg-white/10 blur-2xl" />
            <div className="relative rounded-[2rem] bg-white p-8 shadow-2xl shadow-brand-950/40">
              <Image src={withBase("/logo.png")} alt="MOPH Border Health Learning Center" width={400} height={400} className="h-auto w-full" priority />
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="container-page -mt-10 relative z-10">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {[
            { label: th ? "การประชุม" : "Meetings", value: nMeetings, icon: CalendarDays, c: "from-brand-500 to-brand-700" },
            { label: th ? "หน่วยงานในเครือข่าย" : "Network organizations", value: nContacts, icon: Building2, c: "from-moph-500 to-moph-700" },
            { label: th ? "ผู้เข้าร่วมประชุมรวม" : "Total participants", value: participants._sum.participantsNumber ?? 0, icon: Users, c: "from-blue-500 to-flag-blue" },
            { label: th ? "พื้นที่ที่เกี่ยวข้อง" : "Areas covered", value: areas, icon: MapPinned, c: "from-rose-400 to-flag-red" },
          ].map((s) => (
            <div key={s.label} className="card flex items-center gap-4 p-4 md:p-5">
              <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${s.c} text-white shadow-sm`}>
                <s.icon className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">{fmtNum(s.value)}</div>
                <div className="truncate text-xs text-slate-500 md:text-sm">{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* RECENT + AREAS */}
      <section className="container-page mt-14 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">{th ? "การประชุมล่าสุด" : "Latest meetings"}</h2>
              <p className="text-sm text-slate-500">{th ? "เรียงตามวันที่ประชุม" : "By meeting date"}</p>
            </div>
            <Link href="/meetings" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800">
              {th ? "ดูทั้งหมด" : "View all"} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {recent.map((m) => (
              <Link key={m.id} href={`/meetings/${m.id}`} className="card group flex flex-col p-4 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg">
                <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
                  <CalendarDays className="h-3.5 w-3.5 text-brand-500" />
                  {fmtDate(m.meetingDate, lang)}
                  <Badge tone="slate" className="ml-auto">{nm(m.meetingFormat, lang)}</Badge>
                </div>
                <div className="line-clamp-2 font-medium leading-snug text-slate-800 group-hover:text-brand-700">{m.meetingName}</div>
                <div className="mt-2 line-clamp-1 text-xs text-slate-500">{m.organizer ? nm(m.organizer, lang) : m.organizerOther}</div>
                <div className="mt-auto pt-3">
                  <AreaTags areas={m.workAreas} lang={lang} max={3} compact />
                </div>
              </Link>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <div className="card p-5">
            <h3 className="font-semibold text-slate-900">{th ? "พื้นที่ที่มีข้อมูลมากที่สุด" : "Most active areas"}</h3>
            <p className="mb-4 text-xs text-slate-500">{th ? "การประชุม + หน่วยงาน" : "Meetings + organizations"}</p>
            <ul className="space-y-3">
              {topAreas.map((a) => {
                const max = topAreas[0]?.total || 1;
                return (
                  <li key={a.id}>
                    <Link href={`/search?work_area=${a.id}`} className="group block">
                      <div className="mb-1 flex justify-between text-sm">
                        <span className="text-slate-700 group-hover:text-brand-700">{nm(a, lang)}</span>
                        <span className="text-slate-500">
                          {a._count.meetings} / {a._count.contacts}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${a.country === "Thailand" ? "bg-[var(--viz-thailand)]" : "bg-[var(--viz-myanmar)]"}`}
                          style={{ width: `${(a.total / max) * 100}%` }}
                        />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 flex gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[var(--viz-thailand)]" /> {th ? "ไทย" : "Thailand"}</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[var(--viz-myanmar)]" /> {th ? "เมียนมา" : "Myanmar"}</span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-moph-700 to-moph-900 p-6 text-white shadow-lg">
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
            <FilePlus2 className="h-8 w-8 text-moph-200" />
            <h3 className="mt-3 text-lg font-semibold">{th ? "ร่วมส่งข้อมูลกับเรา" : "Contribute data"}</h3>
            <p className="mt-1 text-sm text-moph-100/90">
              {th
                ? "หน่วยงานในเครือข่ายสามารถบันทึกการประชุมและปรับปรุงข้อมูลหน่วยงานได้ด้วยตนเอง ข้อมูลจะเผยแพร่หลังเจ้าหน้าที่ตรวจสอบ"
                : "Partner organizations can record meetings and update their profile. Submissions are published after review."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {user ? (
                <>
                  <Link href="/submit/meeting" className="btn bg-white text-moph-800 hover:bg-moph-50">{t.nav.submitMeeting}</Link>
                  <Link href="/submit/contact" className="btn border border-white/30 text-white hover:bg-white/10">{t.nav.submitContact}</Link>
                </>
              ) : (
                <>
                  <Link href="/register" className="btn bg-white text-moph-800 hover:bg-moph-50">{t.nav.register}</Link>
                  <Link href="/login" className="btn border border-white/30 text-white hover:bg-white/10">{t.nav.login}</Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
