import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { getUser, isStaff } from "@/lib/auth";
import { getLookups } from "@/lib/lookups";
import { contactWhere, filtersToQuery, parseFilters, type SP } from "@/lib/filters";
import { contactListInclude } from "@/lib/queries";
import { PageHeader, Pagination } from "@/components/ui";
import FilterBar from "@/components/FilterBar";
import { ContactCards } from "@/components/tables";
import { withBase } from "@/lib/base-path";

export const metadata: Metadata = { title: "เครือข่ายหน่วยงาน" };
const PER = 24;

export default async function NetworkPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [{ lang, t }, user, lk] = await Promise.all([getT(), getUser(), getLookups()]);
  const f = parseFilters(sp);
  const page = Math.max(1, parseInt(String(sp.page ?? "1"), 10) || 1);
  const where = contactWhere(f);
  const [total, rows, byType] = await Promise.all([
    prisma.contact.count({ where }),
    prisma.contact.findMany({ where, include: contactListInclude, orderBy: [{ nameEn: "asc" }], skip: (page - 1) * PER, take: PER }),
    prisma.contact.groupBy({ by: ["organizationTypeId"], where, _count: true }),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Border Health Network"
        title={t.nav.network}
        subtitle={lang === "th" ? "หน่วยงานภาครัฐ ภาคประชาสังคม สถาบันการศึกษา และองค์กรระหว่างประเทศ ที่ทำงานด้านสาธารณสุขชายแดน" : "Government, civil society, academic and international partners working on border health"}
        actions={
          <>
            {isStaff(user) && (
              <a href={withBase(`/api/export/contacts${filtersToQuery(sp)}`)} className="btn btn-secondary">
                <Download className="h-4 w-4" /> {t.common.export}
              </a>
            )}
            <Link href="/submit/contact" className="btn btn-primary">
              <Building2 className="h-4 w-4" /> {t.nav.submitContact}
            </Link>
          </>
        }
      >
        <div className="mt-6 flex flex-wrap gap-2">
          {lk.organizationType.map((ot) => {
            const n = byType.find((b) => b.organizationTypeId === ot.id)?._count ?? 0;
            const on = f.orgType.includes(ot.id);
            return (
              <Link
                key={ot.id}
                href={filtersToQuery(sp, { org_type: on ? undefined : ot.id })}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-brand-400 bg-brand-50 text-brand-800" : "border-slate-200 bg-white text-slate-600 hover:border-brand-200"}`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: ot.mapColor ?? "#94a3b8" }} />
                {lang === "th" ? ot.nameTh || ot.nameEn : ot.nameEn}
                <span className="text-slate-400">{n}</span>
              </Link>
            );
          })}
        </div>
      </PageHeader>
      <div className="container-page mt-6 space-y-5">
        <FilterBar lookups={lk} lang={lang} mode="contact" />
        <div className="text-sm text-slate-600">
          {t.common.total} <b className="text-slate-900">{total}</b> {t.common.results}
        </div>
        <ContactCards rows={rows} lang={lang} />
        <Pagination page={page} pages={Math.ceil(total / PER)} lang={lang} hrefFor={(p) => filtersToQuery(sp, { page: p })} />
      </div>
    </>
  );
}
