import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { hasRole, requireRole } from "@/lib/auth";
import AdminNav, { type NavItem } from "./AdminNav";

export const metadata: Metadata = { title: { default: "จัดการระบบ", template: "%s · จัดการระบบ" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("editor");
  const { lang, t } = await getT();
  const th = lang === "th";
  const [pm, pc] = await Promise.all([
    prisma.meeting.count({ where: { status: "pending", deletedAt: null } }),
    prisma.contact.count({ where: { status: "pending", deletedAt: null } }),
  ]);
  const admin = hasRole(user, "admin");
  const items: NavItem[] = [
    { href: "/admin", label: th ? "ภาพรวม" : "Overview", icon: "LayoutGrid" },
    { href: "/admin/review", label: th ? "รอตรวจ" : "Review queue", icon: "ClipboardCheck", badge: pm + pc },
    { href: "/admin/meetings", label: t.nav.meetings, icon: "CalendarDays", section: th ? "ข้อมูล" : "Data" },
    { href: "/admin/contacts", label: t.nav.network, icon: "Building2", section: th ? "ข้อมูล" : "Data" },
    ...(admin
      ? ([
          { href: "/admin/lookups", label: th ? "รายการตัวเลือก" : "Option lists", icon: "ListChecks", section: th ? "ผู้ดูแลระบบ" : "Admin" },
          { href: "/admin/other-answers", label: th ? "คำตอบ “อื่น ๆ”" : "“Other” answers", icon: "MessageSquareDashed", section: th ? "ผู้ดูแลระบบ" : "Admin" },
          { href: "/admin/users", label: th ? "ผู้ใช้" : "Users", icon: "Users", section: th ? "ผู้ดูแลระบบ" : "Admin" },
          { href: "/admin/audit", label: th ? "ประวัติการแก้ไข" : "Audit log", icon: "History", section: th ? "ผู้ดูแลระบบ" : "Admin" },
        ] as NavItem[])
      : []),
  ];
  return (
    <div className="container-page grid gap-6 py-6 lg:grid-cols-[230px_1fr] lg:py-8">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="mb-3 hidden items-center gap-2 px-3 lg:flex">
          <ShieldCheck className="h-5 w-5 text-brand-600" />
          <div>
            <div className="text-sm font-semibold text-slate-800">{t.nav.admin}</div>
            <div className="text-xs text-slate-500">{t.roles[user.role]}</div>
          </div>
        </div>
        <AdminNav items={items} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
