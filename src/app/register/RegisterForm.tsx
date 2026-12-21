"use client";

import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { register } from "@/app/actions/auth";
import SubmitButton from "@/components/SubmitButton";
import { useKeepForm } from "@/components/form/useKeepForm";

export default function RegisterForm({ th }: { th: boolean }) {
  const { state, onSubmit, pending } = useKeepForm(register, undefined);
  const err = (k: string) => state?.fieldErrors?.[k] && <p className="mt-1 text-xs text-red-600">{state.fieldErrors[k]}</p>;
  const L = th
    ? { name: "ชื่อ–นามสกุล", org: "หน่วยงาน / องค์กร", phone: "เบอร์โทรศัพท์", email: "อีเมล", username: "ชื่อผู้ใช้", password: "รหัสผ่าน", confirm: "ยืนยันรหัสผ่าน", submit: "สมัครสมาชิก" }
    : { name: "Full name", org: "Organization", phone: "Phone", email: "Email", username: "Username", password: "Password", confirm: "Confirm password", submit: "Create account" };
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {state?.error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> {state.error}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">{L.name} *</label>
          <input name="displayName" required className="input" autoComplete="name" />
          {err("displayName")}
        </div>
        <div className="sm:col-span-2">
          <label className="label">{L.org} *</label>
          <input name="organization" required className="input" autoComplete="organization" />
          {err("organization")}
        </div>
        <div>
          <label className="label">{L.email} *</label>
          <input name="email" type="email" required className="input" autoComplete="email" />
          {err("email")}
        </div>
        <div>
          <label className="label">{L.phone}</label>
          <input name="phone" className="input" autoComplete="tel" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">{L.username} *</label>
          <input name="username" required className="input" autoComplete="username" pattern="[A-Za-z0-9._\-]{4,32}" />
          <p className="hint">{th ? "a-z, 0-9, . _ - ความยาว 4–32 ตัวอักษร" : "a-z, 0-9, . _ - · 4–32 characters"}</p>
          {err("username")}
        </div>
        <div>
          <label className="label">{L.password} *</label>
          <input name="password" type="password" required minLength={8} className="input" autoComplete="new-password" />
          {err("password")}
        </div>
        <div>
          <label className="label">{L.confirm} *</label>
          <input name="confirm" type="password" required minLength={8} className="input" autoComplete="new-password" />
          {err("confirm")}
        </div>
      </div>
      <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-600">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 accent-brand-600" />
        <span>
          {th
            ? "ข้าพเจ้ายินยอมให้เก็บและใช้ข้อมูลส่วนบุคคลข้างต้น เพื่อการประสานงานด้านสาธารณสุขชายแดนเท่านั้น ตาม พ.ร.บ.คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562"
            : "I consent to the collection and use of the personal data above solely for border health coordination, in line with Thailand's PDPA (2019)."}
        </span>
      </label>
      {err("consent")}
      <SubmitButton pending={pending} className="w-full py-3" pendingText="…">{L.submit}</SubmitButton>
      <p className="text-center text-sm text-slate-600">
        {th ? "มีบัญชีแล้ว?" : "Already have an account?"}{" "}
        <Link href="/login" className="font-medium text-brand-700 hover:underline">{th ? "เข้าสู่ระบบ" : "Sign in"}</Link>
      </p>
    </form>
  );
}
