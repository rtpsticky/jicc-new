import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import type { RecordStatus } from "@prisma/client";
import { cn, nm } from "@/lib/utils";
import { dicts } from "@/lib/dict";
import HoverCard from "./HoverCard";
import type { Lang } from "@/lib/utils";

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_20rem_at_10%_-20%,var(--color-brand-100),transparent),radial-gradient(40rem_16rem_at_100%_0%,var(--color-moph-50),transparent)]" />
      <div className="container-page relative py-8 md:py-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            {eyebrow && <div className="mb-2 text-sm font-medium text-brand-600">{eyebrow}</div>}
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">{title}</h1>
            {subtitle && <p className="mt-2 max-w-3xl text-slate-600">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
        </div>
        {children}
      </div>
    </section>
  );
}

const TONES = {
  brand: "bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-200/80",
  moph: "bg-moph-50 text-moph-800 ring-1 ring-inset ring-moph-200/80",
  slate: "bg-slate-100/80 text-slate-700 ring-1 ring-inset ring-slate-200",
  white: "bg-white text-slate-700 ring-1 ring-inset ring-slate-200",
  amber: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  red: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200",
  blue: "bg-blue-50 text-blue-800 ring-1 ring-inset ring-blue-200/80",
  violet: "bg-violet-50 text-violet-800 ring-1 ring-inset ring-violet-200/80",
  th: "bg-cyan-50 text-cyan-900 ring-1 ring-inset ring-cyan-200",
  mm: "bg-orange-50 text-orange-900 ring-1 ring-inset ring-orange-200",
} as const;
export type Tone = keyof typeof TONES;

export function Badge({
  tone = "slate",
  dot,
  title,
  children,
  className,
}: {
  tone?: Tone;
  /** สีจุดนำหน้า (CSS color) */
  dot?: string;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span title={title} className={cn("chip", TONES[tone], className)}>
      {dot && <span className="chip-dot" style={{ background: dot }} />}
      {children}
    </span>
  );
}

const STATUS_STYLE: Record<RecordStatus, { cls: string; dot: string }> = {
  approved: { cls: "bg-moph-50 text-moph-800 ring-moph-200", dot: "var(--color-moph-500)" },
  pending: { cls: "bg-amber-50 text-amber-800 ring-amber-200", dot: "#f59e0b" },
  rejected: { cls: "bg-red-50 text-red-700 ring-red-200", dot: "var(--color-flag-red)" },
};

export function StatusBadge({ status, lang }: { status: RecordStatus; lang: Lang }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={cn("chip rounded-full px-2.5 ring-1 ring-inset", s.cls)}>
      <span className="chip-dot" style={{ background: s.dot }} />
      {dicts[lang].status[status]}
    </span>
  );
}

/** ป้าย "+n" — ชี้เมาส์เพื่อดูรายการทั้งหมด */
function MoreChip({ count, all, lang = "th" }: { count: number; all: ReactNode[]; lang?: Lang }) {
  return (
    <HoverCard
      width="sm"
      content={
        <div>
          <div className="mb-2 text-xs font-medium text-slate-500">
            {lang === "th" ? `ทั้งหมด ${all.length} รายการ` : `All ${all.length} items`}
          </div>
          <div className="flex flex-wrap gap-1.5">{all}</div>
        </div>
      }
    >
      <span tabIndex={0} className="chip cursor-help bg-white text-slate-500 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-50 hover:text-slate-800 focus:outline-none focus-visible:ring-brand-400">
        +{count}
      </span>
    </HoverCard>
  );
}

/** รายการ tag พร้อมตัด "+n" (ชี้ค้างเพื่อดูที่เหลือ) */
export function Tags({
  items,
  tone = "brand",
  max,
  dot,
  className,
  lang,
}: {
  items: string[];
  tone?: Tone;
  max?: number;
  dot?: string;
  className?: string;
  lang?: Lang;
}) {
  if (!items.length) return null;
  const shown = max ? items.slice(0, max) : items;
  const rest = max ? items.slice(max) : [];
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {shown.map((s) => (
        <Badge key={s} tone={tone} dot={dot}>
          {s}
        </Badge>
      ))}
      {rest.length > 0 && (
        <MoreChip
          count={rest.length}
          lang={lang}
          all={items.map((s) => (
            <Badge key={s} tone={tone} dot={dot} className="whitespace-normal">
              {s}
            </Badge>
          ))}
        />
      )}
    </div>
  );
}

type AreaLike = { workAreaId: number; workArea: { country: string; nameTh: string | null; nameEn: string } };

const COUNTRY_DOT = { Thailand: "var(--viz-thailand)", Myanmar: "var(--viz-myanmar)" } as Record<string, string>;

/** พื้นที่: จุดสีบอกประเทศ (ไทย = ฟ้า, เมียนมา = ส้ม); compact ตัดคำว่า "จังหวัด" ออก */
export function AreaTags({
  areas,
  lang,
  max,
  compact,
  className,
}: {
  areas: AreaLike[];
  lang: Lang;
  max?: number;
  compact?: boolean;
  className?: string;
}) {
  if (!areas.length) return null;
  // ไทยก่อน แล้วเมียนมา เพื่อให้กลุ่มสีเรียงกัน
  const sorted = [...areas].sort((a, b) => (a.workArea.country === b.workArea.country ? 0 : a.workArea.country === "Thailand" ? -1 : 1));
  const shown = max ? sorted.slice(0, max) : sorted;
  const rest = max ? sorted.slice(max) : [];
  const label = (w: AreaLike["workArea"]) => {
    const n = nm(w, lang);
    return compact ? n.replace(/^จังหวัด\s*/, "").replace(/\s+Province$/i, "") : n;
  };
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {shown.map((w) => (
        <Badge key={w.workAreaId} tone="white" dot={COUNTRY_DOT[w.workArea.country]} title={nm(w.workArea, lang)}>
          {label(w.workArea)}
        </Badge>
      ))}
      {rest.length > 0 && (
        <MoreChip
          count={rest.length}
          lang={lang}
          all={sorted.map((w) => (
            <Badge key={w.workAreaId} tone="white" dot={COUNTRY_DOT[w.workArea.country]}>
              {nm(w.workArea, lang)}
            </Badge>
          ))}
        />
      )}
    </div>
  );
}

/** ประเภทหน่วยงาน: จุดสีตามสีบนแผนที่/กราฟ */
export function TypeBadge({ type, lang }: { type: { nameTh: string | null; nameEn: string; mapColor: string | null }; lang: Lang }) {
  const c = type.mapColor ?? "#64748b";
  return (
    <span
      className="chip text-slate-800 ring-1 ring-inset"
      style={{
        background: `color-mix(in srgb, ${c} 9%, white)`,
        // ring สีเดียวกับประเภท แบบอ่อน
        ["--tw-ring-color" as string]: `color-mix(in srgb, ${c} 28%, white)`,
      }}
    >
      <span className="chip-dot" style={{ background: c }} />
      {nm(type, lang)}
    </span>
  );
}

/** คำอธิบายจุดสีประเทศ */
export function CountryLegend({ lang }: { lang: Lang }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-[11px] font-normal text-slate-400">
      <span className="inline-flex items-center gap-1"><span className="chip-dot" style={{ background: COUNTRY_DOT.Thailand }} />{lang === "th" ? "ไทย" : "TH"}</span>
      <span className="inline-flex items-center gap-1"><span className="chip-dot" style={{ background: COUNTRY_DOT.Myanmar }} />{lang === "th" ? "เมียนมา" : "MM"}</span>
    </span>
  );
}

export function Dash() {
  return <span className="text-slate-400">-</span>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-500">
        <Inbox className="h-6 w-6" />
      </div>
      <div className="font-medium text-slate-800">{title}</div>
      {children && <div className="mt-1 text-sm text-slate-500">{children}</div>}
    </div>
  );
}

export function Pagination({
  page,
  pages,
  hrefFor,
  lang,
}: {
  page: number;
  pages: number;
  hrefFor: (p: number) => string;
  lang: Lang;
}) {
  if (pages <= 1) return null;
  const t = dicts[lang].common;
  const nums: number[] = [];
  for (let p = Math.max(1, page - 2); p <= Math.min(pages, page + 2); p++) nums.push(p);
  return (
    <nav className="mt-6 flex items-center justify-between gap-2">
      <span className="text-sm text-slate-500">
        {t.page} {page} {t.of} {pages}
      </span>
      <div className="flex items-center gap-1">
        <Link
          aria-disabled={page <= 1}
          href={hrefFor(Math.max(1, page - 1))}
          className={cn("btn btn-secondary btn-sm", page <= 1 && "pointer-events-none opacity-40")}
        >
          <ChevronLeft className="h-4 w-4" />
        </Link>
        {nums.map((p) => (
          <Link
            key={p}
            href={hrefFor(p)}
            className={cn("btn btn-sm min-w-9", p === page ? "btn-primary" : "btn-secondary")}
          >
            {p}
          </Link>
        ))}
        <Link
          aria-disabled={page >= pages}
          href={hrefFor(Math.min(pages, page + 1))}
          className={cn("btn btn-secondary btn-sm", page >= pages && "pointer-events-none opacity-40")}
        >
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </nav>
  );
}

export function StatCard({
  label,
  value,
  icon,
  tone = "brand",
  hint,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  tone?: "brand" | "moph" | "red" | "blue";
  hint?: ReactNode;
}) {
  const bg = {
    brand: "from-brand-500 to-brand-700",
    moph: "from-moph-500 to-moph-700",
    red: "from-rose-400 to-flag-red",
    blue: "from-blue-500 to-flag-blue",
  }[tone];
  return (
    <div className="card relative overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm text-slate-500">{label}</div>
          <div className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">{value}</div>
          {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
        </div>
        {icon && (
          <div className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-sm", bg)}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

export function Field({ label, children, full }: { label: string; children: ReactNode; full?: boolean }) {
  return (
    <div className={cn(full && "sm:col-span-2")}>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-slate-800">{children ?? <span className="text-slate-400">-</span>}</dd>
    </div>
  );
}

export function SectionCard({ title, icon, children, className, action }: { title: ReactNode; icon?: ReactNode; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={cn("card", className)}>
      <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-4">
        {icon && <span className="text-brand-600">{icon}</span>}
        <h2 className="font-semibold text-slate-800">{title}</h2>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function OtherNote({ text, lang }: { text: string | null; lang: Lang }) {
  if (!text) return null;
  return (
    <div className="mt-2 rounded-lg border border-dashed border-amber-300 bg-amber-50/60 px-3 py-2 text-sm text-amber-800">
      <span className="font-medium">{dicts[lang].common.other}:</span> {text}
    </div>
  );
}
