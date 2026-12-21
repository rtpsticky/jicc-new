"use client";

import { useActionState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { changePassword, updateProfile, type FormState } from "@/app/actions/auth";
import SubmitButton from "@/components/SubmitButton";

function Msg({ s, ok }: { s: FormState; ok: string }) {
  if (s?.error) return <p className="flex items-center gap-1.5 text-sm text-red-600"><AlertCircle className="h-4 w-4" />{s.error}</p>;
  if (s?.ok) return <p className="flex items-center gap-1.5 text-sm text-moph-700"><CheckCircle2 className="h-4 w-4" />{ok}</p>;
  return null;
}

export function ProfileForm({ user, th }: { user: { displayName: string; organization: string | null; phone: string | null }; th: boolean }) {
  const [s, action] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="space-y-3">
      <div><label className="label">{th ? "ชื่อ–นามสกุล" : "Full name"}</label><input name="displayName" defaultValue={user.displayName} className="input" /></div>
      <div><label className="label">{th ? "หน่วยงาน" : "Organization"}</label><input name="organization" defaultValue={user.organization ?? ""} className="input" /></div>
      <div><label className="label">{th ? "เบอร์โทรศัพท์" : "Phone"}</label><input name="phone" defaultValue={user.phone ?? ""} className="input" /></div>
      <div className="flex items-center gap-3"><SubmitButton>{th ? "บันทึก" : "Save"}</SubmitButton><Msg s={s} ok={th ? "บันทึกแล้ว" : "Saved"} /></div>
    </form>
  );
}

export function PasswordForm({ th }: { th: boolean }) {
  const [s, action] = useActionState(changePassword, undefined);
  return (
    <form action={action} className="space-y-3">
      <div><label className="label">{th ? "รหัสผ่านปัจจุบัน" : "Current password"}</label><input name="current" type="password" required className="input" autoComplete="current-password" /></div>
      <div><label className="label">{th ? "รหัสผ่านใหม่" : "New password"}</label><input name="next" type="password" required minLength={8} className="input" autoComplete="new-password" /></div>
      <div><label className="label">{th ? "ยืนยันรหัสผ่านใหม่" : "Confirm new password"}</label><input name="confirm" type="password" required minLength={8} className="input" autoComplete="new-password" /></div>
      <div className="flex items-center gap-3"><SubmitButton>{th ? "เปลี่ยนรหัสผ่าน" : "Change password"}</SubmitButton><Msg s={s} ok={th ? "เปลี่ยนรหัสผ่านแล้ว" : "Password changed"} /></div>
    </form>
  );
}
