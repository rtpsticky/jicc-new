"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, SlidersHorizontal, RotateCcw } from "lucide-react";
import MultiSelect, { type Option } from "./MultiSelect";
import { dicts } from "@/lib/dict";
import { cn, type Lang } from "@/lib/utils";

type L = { id: number; nameEn: string; nameTh: string | null; country?: string };
export type FilterLookups = {
  workArea: L[];
  targetGroup: L[];
  diseaseGroup: L[];
  scope: L[];
  meetingFormat?: L[];
  organization?: L[];
  organizationType?: L[];
  topicCollaboration?: L[];
};

const KEYS = ["q", "country", "work_area", "target_group", "disease_group", "scope", "from", "to", "format", "organizer", "organizer_type", "org_type", "topic"];

export default function FilterBar({
  lookups,
  lang,
  mode,
}: {
  lookups: FilterLookups;
  lang: Lang;
  mode: "meeting" | "contact" | "both";
}) {
  const t = dicts[lang];
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const get = (k: string) => (sp.get(k) ? sp.get(k)!.split(",") : []);
  const [state, setState] = useState<Record<string, string[]>>(() => Object.fromEntries(KEYS.map((k) => [k, get(k)])));
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [from, setFrom] = useState(sp.get("from") ?? "");
  const [to, setTo] = useState(sp.get("to") ?? "");
  const advancedCount = KEYS.filter((k) => !["q"].includes(k) && (k === "from" ? from : k === "to" ? to : state[k]?.length)).length;
  const [showMore, setShowMore] = useState(advancedCount > 0);

  const opts = (list: L[] | undefined, withCountry = false): Option[] =>
    (list ?? []).map((o) => ({
      value: String(o.id),
      label: lang === "th" ? o.nameTh || o.nameEn : o.nameEn,
      group: withCountry ? (o.country === "Thailand" ? (lang === "th" ? "ประเทศไทย" : "Thailand") : lang === "th" ? "เมียนมา" : "Myanmar") : undefined,
    }));
  const set = (k: string) => (v: string[]) => setState((s) => ({ ...s, [k]: v }));

  const apply = (e?: React.FormEvent) => {
    e?.preventDefault();
    const p = new URLSearchParams(sp.toString());
    for (const k of KEYS) p.delete(k);
    p.delete("page");
    if (q.trim()) p.set("q", q.trim());
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    for (const [k, v] of Object.entries(state)) if (v.length && !["q", "from", "to"].includes(k)) p.set(k, v.join(","));
    const s = p.toString();
    start(() => router.push(`${pathname}${s ? `?${s}` : ""}`, { scroll: false }));
  };
  const reset = () => {
    setState(Object.fromEntries(KEYS.map((k) => [k, []])));
    setQ("");
    setFrom("");
    setTo("");
    const p = new URLSearchParams(sp.toString());
    for (const k of [...KEYS, "page"]) p.delete(k);
    const s = p.toString();
    start(() => router.push(`${pathname}${s ? `?${s}` : ""}`, { scroll: false }));
  };

  const countryOpts: Option[] = [
    { value: "Thailand", label: lang === "th" ? "ประเทศไทย" : "Thailand" },
    { value: "Myanmar", label: lang === "th" ? "เมียนมา" : "Myanmar" },
  ];

  return (
    <form onSubmit={apply} className={cn("card p-4 transition md:p-5", pending && "opacity-70")}>
      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.f.keywordPh} className="input pl-10" />
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setShowMore((s) => !s)} className="btn btn-secondary">
            <SlidersHorizontal className="h-4 w-4" />
            {t.f.filters}
            {advancedCount > 0 && <span className="chip bg-brand-600 text-white">{advancedCount}</span>}
          </button>
          <button type="submit" className="btn btn-primary min-w-24">
            <Search className="h-4 w-4" />
            {t.f.apply}
          </button>
        </div>
      </div>

      {showMore && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MultiSelect options={countryOpts} value={state.country} onChange={set("country")} placeholder={t.f.country} lang={lang} />
            <MultiSelect options={opts(lookups.workArea, true)} value={state.work_area} onChange={set("work_area")} placeholder={t.f.workArea} lang={lang} />
            <MultiSelect options={opts(lookups.targetGroup)} value={state.target_group} onChange={set("target_group")} placeholder={t.f.targetGroup} lang={lang} />
            <MultiSelect options={opts(lookups.diseaseGroup)} value={state.disease_group} onChange={set("disease_group")} placeholder={t.f.diseaseGroup} lang={lang} />
            <MultiSelect options={opts(lookups.scope)} value={state.scope} onChange={set("scope")} placeholder={t.f.scope} lang={lang} />
            {(mode === "meeting" || mode === "both") && (
              <>
                <MultiSelect options={opts(lookups.meetingFormat)} value={state.format} onChange={set("format")} placeholder={t.f.format} lang={lang} />
                <MultiSelect options={opts(lookups.organizationType)} value={state.organizer_type} onChange={set("organizer_type")} placeholder={t.f.organizerType} lang={lang} />
                <MultiSelect options={opts(lookups.organization)} value={state.organizer} onChange={set("organizer")} placeholder={t.f.organizer} lang={lang} searchable />
                <div className="grid grid-cols-2 gap-2 sm:col-span-2">
                  <label className="relative">
                    <span className="absolute -top-2 left-3 bg-white px-1 text-[11px] text-slate-500">{t.f.from}</span>
                    <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input" />
                  </label>
                  <label className="relative">
                    <span className="absolute -top-2 left-3 bg-white px-1 text-[11px] text-slate-500">{t.f.to}</span>
                    <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input" />
                  </label>
                </div>
              </>
            )}
            {(mode === "contact" || mode === "both") && (
              <>
                {mode === "contact" && (
                  <MultiSelect options={opts(lookups.organizationType)} value={state.org_type} onChange={set("org_type")} placeholder={t.f.orgType} lang={lang} />
                )}
                <MultiSelect options={opts(lookups.topicCollaboration)} value={state.topic} onChange={set("topic")} placeholder={t.f.topic} lang={lang} />
              </>
            )}
          </div>
          <div className="mt-3 flex justify-end">
            <button type="button" onClick={reset} className="btn btn-ghost btn-sm">
              <RotateCcw className="h-3.5 w-3.5" /> {t.f.clear}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
