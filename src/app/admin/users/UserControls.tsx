"use client";

import { useActionState, useState, useTransition } from "react";
import { KeyRound, Loader2, Power, UserPlus, Copy, Check } from "lucide-react";
import type { Role } from "@prisma/client";
import { createUser, resetUserPassword, setUserRole, toggleUserActive } from "@/app/actions/admin";
import { Select } from "@/components/Select";

export function RoleSelect({ id, role, disabled, labels }: { id: number; role: Role; disabled?: boolean; labels: Record<Role, string> }) {
  const [pending, start] = useTransition();
  return (
    <Select
      defaultValue={role}
      required
      size="sm"
      searchable={false}
      disabled={disabled || pending}
      onChange={(v) => v && start(async () => { await setUserRole(id, v as Role); })}
      options={(["admin", "editor", "member"] as Role[]).map((r) => ({ value: r, label: labels[r] }))}
      className="w-36"
    />
  );
}

function Secret({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 font-mono text-xs text-amber-900 ring-1 ring-amber-200">
      {text}
      <button type="button" onClick={() => { navigator.clipboard.writeText(text); setCopied(true); }} className="text-amber-700">
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </span>
  );
}

export function UserActions({ id, active, self, th }: { id: number; active: boolean; self: boolean; th: boolean }) {
  const [pending, start] = useTransition();
  const [temp, setTemp] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  if (self) return <span className="text-xs text-slate-400">{th ? "(คุณ)" : "(you)"}</span>;
  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {temp && <Secret text={temp} />}
      {confirmReset ? (
        <>
          <button type="button" disabled={pending} className="btn btn-secondary btn-sm" onClick={() => start(async () => { const r = await resetUserPassword(id); if (r?.message) setTemp(r.message); setConfirmReset(false); })}>
            {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{th ? "ยืนยันรีเซ็ต" : "Confirm reset"}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmReset(false)}>{th ? "ยกเลิก" : "Cancel"}</button>
        </>
      ) : (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmReset(true)} title={th ? "รีเซ็ตรหัสผ่าน" : "Reset password"}>
          <KeyRound className="h-4 w-4" />
        </button>
      )}
      <button type="button" disabled={pending} className={`btn btn-sm ${active ? "btn-ghost text-slate-500 hover:text-flag-red" : "btn-moph"}`} onClick={() => start(async () => { await toggleUserActive(id); })} title={active ? (th ? "ปิดบัญชี" : "Deactivate") : th ? "เปิดบัญชี" : "Activate"}>
        <Power className="h-4 w-4" />{!active && (th ? "เปิดใช้" : "Enable")}
      </button>
    </div>
  );
}

export function CreateUserForm({ th, labels }: { th: boolean; labels: Record<Role, string> }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createUser, undefined);
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="btn btn-primary"><UserPlus className="h-4 w-4" />{th ? "เพิ่มผู้ใช้" : "Add user"}</button>;
  return (
    <form action={action} className="card mb-6 grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-5">
      <input name="displayName" required placeholder={th ? "ชื่อ–นามสกุล" : "Full name"} className="input" />
      <input name="organization" placeholder={th ? "หน่วยงาน" : "Organization"} className="input" />
      <input name="email" type="email" required placeholder="Email" className="input" />
      <input name="username" required placeholder={th ? "ชื่อผู้ใช้" : "Username"} className="input" />
      <Select
        name="role"
        defaultValue="editor"
        required
        searchable={false}
        options={(["editor", "admin", "member"] as Role[]).map((r) => ({ value: r, label: labels[r] }))}
        lang={th ? "th" : "en"}
      />
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-5">
        <button disabled={pending} className="btn btn-primary">{pending && <Loader2 className="h-4 w-4 animate-spin" />}{th ? "สร้างผู้ใช้" : "Create user"}</button>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost">{th ? "ปิด" : "Close"}</button>
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
        {state?.message && <span className="text-sm text-moph-700">{state.message}</span>}
      </div>
    </form>
  );
}
