"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Check, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type Opt = { id: number; label: string; sub?: string; group?: string };

export function Q({
  n,
  label,
  required,
  hint,
  error,
  children,
}: {
  n?: string | number;
  label: string;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div data-error={error ? "true" : undefined} className={cn("rounded-2xl border bg-white p-5 transition", error ? "border-red-300 ring-4 ring-red-50" : "border-slate-200")}>
      <div className="mb-3">
        <div className="flex items-start gap-2 font-medium text-slate-800">
          {n != null && <span className="mt-0.5 grid h-6 min-w-6 place-items-center rounded-md bg-brand-50 px-1 text-xs font-semibold text-brand-700">{n}</span>}
          <span>
            {label}
            {required && <span className="ml-1 text-flag-red">*</span>}
          </span>
        </div>
        {hint && <div className="hint ml-8">{hint}</div>}
      </div>
      {children}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function Section({ step, title, desc, children }: { step: number; title: string; desc?: string; children: ReactNode }) {
  return (
    <section className="scroll-mt-24" id={`s${step}`}>
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-moph-700 text-sm font-semibold text-white shadow-sm">{step}</span>
        <div>
          <h2 className="font-semibold text-slate-900">{title}</h2>
          {desc && <p className="text-xs text-slate-500">{desc}</p>}
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Box({ on, round }: { on: boolean; round?: boolean }) {
  return (
    <span
      className={cn(
        "mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center border transition",
        round ? "rounded-full" : "rounded-[5px]",
        on ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white",
      )}
    >
      {on && (round ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : <Check className="h-3 w-3" strokeWidth={3} />)}
    </span>
  );
}

function OptionRow({ on, round, onClick, children }: { on: boolean; round?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition",
        on ? "border-brand-300 bg-brand-50/70 text-brand-900" : "border-slate-200 text-slate-700 hover:border-brand-200 hover:bg-slate-50",
      )}
    >
      <Box on={on} round={round} />
      <span className="min-w-0">{children}</span>
    </button>
  );
}

function Label({ o }: { o: Opt }) {
  return (
    <>
      {o.label}
      {o.sub && <span className="block text-xs text-slate-500">{o.sub}</span>}
    </>
  );
}

/** เลือก 1 ค่า (+ อื่น ๆ) — ส่งค่า name=<id|other>, name_other=<ข้อความ> */
export function RadioOther({
  name,
  options,
  defaultValue,
  defaultOther,
  allowOther = true,
  otherLabel,
  cols = 2,
}: {
  name: string;
  options: Opt[];
  defaultValue?: number | null;
  defaultOther?: string | null;
  allowOther?: boolean;
  otherLabel: string;
  cols?: 1 | 2 | 3;
}) {
  const [v, setV] = useState<string>(defaultValue ? String(defaultValue) : defaultOther ? "other" : "");
  const [other, setOther] = useState(defaultOther ?? "");
  return (
    <div>
      <input type="hidden" name={name} value={v} />
      <input type="hidden" name={`${name}_other`} value={v === "other" ? other : ""} />
      <div className={cn("grid gap-2", cols === 2 && "sm:grid-cols-2", cols === 3 && "sm:grid-cols-3")}>
        {options.map((o) => (
          <OptionRow key={o.id} round on={v === String(o.id)} onClick={() => setV(String(o.id))}>
            <Label o={o} />
          </OptionRow>
        ))}
        {allowOther && (
          <OptionRow round on={v === "other"} onClick={() => setV("other")}>
            {otherLabel}
          </OptionRow>
        )}
      </div>
      {allowOther && v === "other" && (
        <input autoFocus value={other} onChange={(e) => setOther(e.target.value)} className="input mt-2" placeholder={otherLabel} />
      )}
    </div>
  );
}

/** เลือกหลายค่า (+ อื่น ๆ) — ส่งค่า name=<id> หลายตัว, name_other=<ข้อความ> */
export function CheckOther({
  name,
  options,
  defaultValue = [],
  defaultOther,
  otherLabel,
  cols = 2,
  searchable,
  extra,
}: {
  name: string;
  options: Opt[];
  defaultValue?: number[];
  defaultOther?: string | null;
  otherLabel: string;
  cols?: 1 | 2 | 3;
  searchable?: boolean;
  extra?: { name: string; label: string; defaultChecked?: boolean };
}) {
  const [sel, setSel] = useState<Set<number>>(new Set(defaultValue));
  const [hasOther, setHasOther] = useState(!!defaultOther);
  const [other, setOther] = useState(defaultOther ?? "");
  const [extraOn, setExtraOn] = useState(!!extra?.defaultChecked);
  const [q, setQ] = useState("");
  const toggle = (id: number) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const shown = useMemo(
    () => (q ? options.filter((o) => (o.label + " " + (o.sub ?? "")).toLowerCase().includes(q.toLowerCase())) : options),
    [q, options],
  );

  return (
    <div>
      {[...sel].map((id) => (
        <input key={id} type="hidden" name={name} value={id} />
      ))}
      <input type="hidden" name={`${name}_other`} value={hasOther ? other : ""} />
      {extra && <input type="hidden" name={extra.name} value={extraOn ? "1" : ""} />}
      {searchable && (
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} className="input pl-10" placeholder="ค้นหา / Search…" />
          {sel.size > 0 && <span className="chip absolute right-3 top-1/2 -translate-y-1/2 bg-brand-600 text-white">{sel.size}</span>}
        </div>
      )}
      <div className={cn("grid gap-2", searchable && "max-h-96 overflow-auto pr-1", cols === 2 && "sm:grid-cols-2", cols === 3 && "sm:grid-cols-3")}>
        {shown.map((o, i, all) => {
          const header = o.group && (i === 0 || all[i - 1].group !== o.group) ? o.group : null;
          return (
            <div key={o.id} className={cn(header && "contents")}>
              {header && <div className="col-span-full mt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{header}</div>}
              <OptionRow on={sel.has(o.id)} onClick={() => toggle(o.id)}>
                <Label o={o} />
              </OptionRow>
            </div>
          );
        })}
      </div>
      <div className={cn("mt-2 grid gap-2", cols === 2 && "sm:grid-cols-2")}>
        {extra && (
          <OptionRow on={extraOn} onClick={() => setExtraOn((x) => !x)}>
            {extra.label}
          </OptionRow>
        )}
        <OptionRow on={hasOther} onClick={() => setHasOther((x) => !x)}>
          {otherLabel}
        </OptionRow>
      </div>
      {hasOther && <input autoFocus value={other} onChange={(e) => setOther(e.target.value)} className="input mt-2" placeholder={otherLabel} />}
    </div>
  );
}
