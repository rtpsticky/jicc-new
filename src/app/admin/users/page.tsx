import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { requireRole } from "@/lib/auth";
import { fmtDateTime } from "@/lib/utils";
import AdminTitle from "../AdminTitle";
import { CreateUserForm, RoleSelect, UserActions } from "./UserControls";

export const metadata: Metadata = { title: "ผู้ใช้" };

export default async function UsersPage() {
  const me = await requireRole("admin");
  const { lang, t } = await getT();
  const th = lang === "th";
  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { createdAt: "desc" }],
    include: { _count: { select: { meetingsCreated: true, contactsCreated: true } } },
  });
  return (
    <>
      <AdminTitle
        title={th ? "ผู้ใช้งาน" : "Users"}
        subtitle={th ? "สมาชิกสมัครเองได้ที่หน้าสมัครสมาชิก · กำหนดบทบาทเจ้าหน้าที่/ผู้ดูแลระบบได้ที่นี่" : "Members sign up themselves · assign editor/admin roles here"}
        actions={<CreateUserForm th={th} labels={t.roles} />}
      />
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th className="min-w-56">{th ? "ผู้ใช้" : "User"}</th>
                <th className="min-w-40">{th ? "หน่วยงาน" : "Organization"}</th>
                <th>{th ? "บทบาท" : "Role"}</th>
                <th className="text-right">{th ? "ส่งข้อมูล" : "Submissions"}</th>
                <th className="whitespace-nowrap">{th ? "เข้าใช้ล่าสุด" : "Last login"}</th>
                <th className="text-right">{th ? "จัดการ" : "Actions"}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className={u.isActive ? "" : "opacity-50"}>
                  <td>
                    <div className="font-medium text-slate-800">{u.displayName}</div>
                    <div className="text-xs text-slate-500">@{u.username} · {u.email}</div>
                  </td>
                  <td className="text-sm text-slate-600">{u.organization ?? "-"}</td>
                  <td><RoleSelect id={u.id} role={u.role} disabled={u.id === me.id} labels={t.roles} /></td>
                  <td className="text-right tabular-nums text-slate-600">{u._count.meetingsCreated + u._count.contactsCreated}</td>
                  <td className="whitespace-nowrap text-xs text-slate-500">{u.lastLoginAt ? fmtDateTime(u.lastLoginAt, lang) : "-"}</td>
                  <td><UserActions id={u.id} active={u.isActive} self={u.id === me.id} th={th} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
