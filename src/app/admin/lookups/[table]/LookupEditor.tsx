"use client";

import { useActionState, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Check, Eye, EyeOff, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { deleteLookup, moveLookup, saveLookup, toggleLookup } from "@/app/actions/admin";
import { cn } from "@/lib/utils";
import { Select } from "@/components/Select";

export type Row = {
  id: number;
  nameEn: string;
  nameTh: string | null;
  isActive: boolean;
  usage: number;
  country?: string;
  mapColor?: string | null;
  organizationTypeId?: number | null;
  contactId?: number | null;
};
type Ref = { id: number; name: string };

function ExtraFields({ table, row, types, contacts, th }: { table: string; row?: Row; types: Ref[]; contacts: Ref[]; th: boolean }) {
  if (table === "workArea")
    return (
      <Select name="country" defaultValue={row?.country ?? "Thailand"} required searchable={false} lang={th ? "th" : "en"} options={[{ value: "Thailand", label: th ? "ประเทศไทย" : "Thailand" }, { value: "Myanmar", label: th ? "เมียนมา" : "Myanmar" }]} />
    );
  if (table === "organizationType")
    return <input type="color" name="mapColor" defaultValue={row?.mapColor ?? "#0891b2"} className="h-[42px] w-full cursor-pointer rounded-xl border border-slate-300 bg-white p-1" title={th ? "สีหมุดบนแผนที่" : "Map color"} />;
  if (table === "organization")
    return (
      <div className="grid gap-2">
        <Select
          name="organizationTypeId"
          defaultValue={row?.organizationTypeId ? String(row.organizationTypeId) : null}
          placeholder={th ? "ชนิดหน่วยงาน" : "Organization type"}
          options={types.map((t) => ({ value: String(t.id), label: t.name }))}
          lang={th ? "th" : "en"}
        />
        <Select
          name="contactId"
          defaultValue={row?.contactId ? String(row.contactId) : null}
          placeholder={th ? "ผูกโปรไฟล์เครือข่าย (พิมพ์ค้นหา)" : "Link network profile (type to search)"}
          options={contacts.map((c) => ({ value: String(c.id), label: c.name }))}
          lang={th ? "th" : "en"}
        />
      </div>
    );
  return null;
}

function EditForm({ table, row, types, contacts, th, onDone }: { table: string; row?: Row; types: Ref[]; contacts: Ref[]; th: boolean; onDone: () => void }) {
  const [state, action, pending] = useActionState(async (s: Awaited<ReturnType<typeof saveLookup>>, fd: FormData) => {
    const r = await saveLookup(table, row?.id ?? null, s, fd);
    if (r?.ok) onDone();
    return r;
  }, undefined);
  const hasExtra = ["workArea", "organizationType", "organization"].includes(table);
  return (
    <form action={action} className="grid gap-2 rounded-xl border border-brand-200 bg-brand-50/40 p-3 md:grid-cols-[1fr_1fr_auto]">
      <input name="nameTh" defaultValue={row?.nameTh ?? ""} placeholder={th ? "ชื่อภาษาไทย" : "Thai name"} className="input" />
      <input name="nameEn" defaultValue={row?.nameEn ?? ""} placeholder={th ? "ชื่อภาษาอังกฤษ *" : "English name *"} required className="input" />
      <div className="flex gap-2 md:row-span-2 md:flex-col">
        <button disabled={pending} className="btn btn-primary btn-sm h-[42px]">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{th ? "บันทึก" : "Save"}</button>
        <button type="button" onClick={onDone} className="btn btn-ghost btn-sm"><X className="h-4 w-4" /></button>
      </div>
      {hasExtra && <div className="md:col-span-2"><ExtraFields table={table} row={row} types={types} contacts={contacts} th={th} /></div>}
      {state?.error && <p className="text-sm text-red-600 md:col-span-3">{state.error}</p>}
    </form>
  );
}

export default function LookupEditor({ table, rows, types, contacts, th }: { table: string; rows: Row[]; types: Ref[]; contacts: Ref[]; th: boolean }) {
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const run = (fn: () => Promise<{ error?: string } | undefined>) =>
    start(async () => {
      setErr(null);
      const r = await fn();
      if (r?.error) setErr(r.error);
    });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{rows.length} {th ? "รายการ" : "items"}</p>
        <button type="button" onClick={() => setEditing("new")} className="btn btn-primary"><Plus className="h-4 w-4" />{th ? "เพิ่มตัวเลือก" : "Add option"}</button>
      </div>
      {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
      {editing === "new" && <EditForm table={table} types={types} contacts={contacts} th={th} onDone={() => setEditing(null)} />}
      <div className={cn("card divide-y divide-slate-100 overflow-hidden", pending && "opacity-70")}>
        {rows.map((r, i) =>
          editing === r.id ? (
            <div key={r.id} className="p-3"><EditForm table={table} row={r} types={types} contacts={contacts} th={th} onDone={() => setEditing(null)} /></div>
          ) : (
            <div key={r.id} className={cn("flex items-center gap-3 px-4 py-3", !r.isActive && "bg-slate-50")}>
              <div className="flex flex-col">
                <button type="button" disabled={i === 0} onClick={() => run(() => moveLookup(table, r.id, -1))} className="text-slate-300 hover:text-brand-600 disabled:opacity-30" aria-label="up"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" disabled={i === rows.length - 1} onClick={() => run(() => moveLookup(table, r.id, 1))} className="text-slate-300 hover:text-brand-600 disabled:opacity-30" aria-label="down"><ArrowDown className="h-4 w-4" /></button>
              </div>
              {r.mapColor !== undefined && <span className="h-4 w-4 shrink-0 rounded" style={{ background: r.mapColor ?? "#cbd5e1" }} />}
              <div className={cn("min-w-0 flex-1", !r.isActive && "opacity-50")}>
                <div className="font-medium text-slate-800">{r.nameTh || r.nameEn}</div>
                <div className="text-xs text-slate-500">
                  {r.nameTh ? r.nameEn : ""}
                  {r.country && ` · ${r.country}`}
                  {r.organizationTypeId != null && ` · ${types.find((t) => t.id === r.organizationTypeId)?.name ?? ""}`}
                  {r.contactId != null && ` · 🔗 ${contacts.find((c) => c.id === r.contactId)?.name ?? ""}`}
                </div>
              </div>
              <span className="chip bg-slate-100 text-slate-600" title={th ? "จำนวนครั้งที่ถูกใช้" : "Usage"}>{r.usage}</span>
              {!r.isActive && <span className="chip bg-slate-200 text-slate-600">{th ? "ปิดใช้งาน" : "Inactive"}</span>}
              <div className="flex gap-1">
                <button type="button" onClick={() => setEditing(r.id)} className="btn btn-ghost btn-sm" aria-label="edit"><Pencil className="h-4 w-4" /></button>
                <button type="button" onClick={() => run(() => toggleLookup(table, r.id))} className="btn btn-ghost btn-sm" title={r.isActive ? (th ? "ปิดใช้งาน" : "Deactivate") : th ? "เปิดใช้งาน" : "Activate"}>
                  {r.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                {r.usage === 0 && (
                  <button type="button" onClick={() => run(() => deleteLookup(table, r.id))} className="btn btn-ghost btn-sm text-slate-400 hover:text-flag-red" aria-label="delete"><Trash2 className="h-4 w-4" /></button>
                )}
              </div>
            </div>
          ),
        )}
      </div>
    </div>
  );
}
