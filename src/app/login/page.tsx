import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n";
import { getUser } from "@/lib/auth";
import AuthShell from "@/components/AuthShell";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [{ lang, t }, user, sp] = await Promise.all([getT(), getUser(), searchParams]);
  const next = sp.next?.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/";
  if (user) redirect(next);
  const th = lang === "th";
  return (
    <AuthShell
      title={t.nav.login}
      subtitle={th ? "เข้าสู่ระบบเพื่อส่งข้อมูลหรือจัดการข้อมูลของหน่วยงาน" : "Sign in to submit or manage your organization's data"}
      points={
        th
          ? ["บันทึกการประชุมด้านสาธารณสุขชายแดน", "ปรับปรุงข้อมูลหน่วยงานในเครือข่าย", "ติดตามสถานะการตรวจสอบข้อมูลที่ส่ง"]
          : ["Record border health meetings", "Keep your organization profile up to date", "Track the review status of your submissions"]
      }
    >
      <div className="card p-6 md:p-8">
        <LoginForm
          next={next}
          labels={{ username: th ? "ชื่อผู้ใช้ หรือ อีเมล" : "Username or email", password: th ? "รหัสผ่าน" : "Password", submit: t.nav.login }}
        />
      </div>
      <p className="mt-6 text-center text-sm text-slate-600">
        {th ? "ยังไม่มีบัญชี?" : "No account yet?"}{" "}
        <Link href={`/register${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-brand-700 hover:underline">
          {t.nav.register}
        </Link>
      </p>
    </AuthShell>
  );
}
