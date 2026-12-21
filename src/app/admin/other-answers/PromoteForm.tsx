"use client";

import { useActionState, useState } from "react";
import { ArrowUpRight, Check, Loader2, X } from "lucide-react";
import { promoteOther } from "@/app/actions/admin";
import { Select } from "@/components/Select";

export default function PromoteForm({
  entity,
  field,
  value,
  table,
  options,
  th,
}: {
  entity: "meeting" | "contact";
  field: string;
  value: string;
  table: string;
  options: { id: number; name: string }[];
  th: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [state, action, pending] = useActionState(promoteOther.bind(null, entity, field, value), undefined);

  if (state?.ok) return <span className="chip bg-moph-50 text-moph-700"><Check className="h-3 w-3" />{state.message}</span>;
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-secondary btn-sm">
        <ArrowUpRight className="h-3.5 w-3.5" /> {th ? "เพิ่มเป็นตัวเลือก" : "Make an option"}
      </button>
    );
  return (
    <form action={action} className="mt-2 w-full space-y-2 rounded-xl border border-brand-200 bg-brand-50/40 p-3">
      <div className="flex gap-1 text-xs">
        {(["new", "existing"] as const).map((m) => (
          <button key={m} type="button" onClick={() => setMode(m)} className={`rounded-lg px-2.5 py-1 font-medium ${mode === m ? "bg-brand-600 text-white" : "bg-white text-slate-600"}`}>
            {m === "new" ? (th ? "สร้างตัวเลือกใหม่" : "New option") : th ? "รวมกับตัวเลือกที่มีอยู่" : "Merge into existing"}
          </button>
        ))}
      </div>
      {mode === "new" ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <input name="nameTh" placeholder={th ? "ชื่อภาษาไทย" : "Thai name"} className="input" />
          <input name="nameEn" defaultValue={value.slice(0, 120)} required placeholder={th ? "ชื่อภาษาอังกฤษ *" : "English name *"} className="input" />
          {table === "workArea" && (
            <Select name="country" defaultValue="Thailand" required searchable={false} lang={th ? "th" : "en"} options={[{ value: "Thailand", label: th ? "ประเทศไทย" : "Thailand" }, { value: "Myanmar", label: th ? "เมียนมา" : "Myanmar" }]} />
          )}
          {table === "organizationType" && <input type="color" name="mapColor" defaultValue="#64748b" className="h-[42px] w-full rounded-xl border border-slate-300 bg-white p-1" />}
        </div>
      ) : (
        <Select
          name="existingId"
          required
          placeholder={th ? "เลือกตัวเลือก (พิมพ์ค้นหา)" : "Choose option (type to search)"}
          options={options.map((o) => ({ value: String(o.id), label: o.name }))}
          lang={th ? "th" : "en"}
        />
      )}
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost btn-sm"><X className="h-3.5 w-3.5" /></button>
        <button disabled={pending} className="btn btn-primary btn-sm">{pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{th ? "ยืนยัน" : "Confirm"}</button>
      </div>
    </form>
  );
}
