import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n";
import { getUser } from "@/lib/auth";
import AuthShell from "@/components/AuthShell";
import RegisterForm from "./RegisterForm";

export const metadata: Metadata = { title: "สมัครสมาชิก" };

export default async function RegisterPage() {
  const [{ lang, t }, user] = await Promise.all([getT(), getUser()]);
  if (user) redirect("/me");
  const th = lang === "th";
  return (
    <AuthShell
      title={t.nav.register}
      subtitle={th ? "สำหรับหน่วยงานในเครือข่ายสาธารณสุขชายแดนที่ต้องการส่งข้อมูล" : "For border health partners who want to contribute data"}
      points={
        th
          ? ["สมัครฟรี ใช้งานได้ทันที", "ข้อมูลที่ส่งจะเผยแพร่หลังเจ้าหน้าที่ตรวจสอบ", "ข้อมูลผู้ประสานงานไม่เปิดเผยต่อสาธารณะ"]
          : ["Free, instant account", "Submissions are published after staff review", "Coordinator details are never public"]
      }
    >
      <div className="card p-6 md:p-8">
        <RegisterForm th={th} />
      </div>
    </AuthShell>
  );
}
