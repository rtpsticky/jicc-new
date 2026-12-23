"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ClipboardList, FilePlus2, Building2, LayoutDashboard, LogOut, ShieldCheck } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { dicts } from "@/lib/dict";
import type { Lang } from "@/lib/utils";
import type { Role } from "@prisma/client";

export default function UserMenu({
  user,
  lang,
  pending,
}: {
  user: { displayName: string; role: Role; username: string };
  lang: Lang;
  pending: number;
}) {
  const t = dicts[lang];
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  const staff = user.role !== "member";
  const initials = user.displayName.trim().slice(0, 1).toUpperCase();

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1 pl-1 pr-2 text-sm transition hover:border-brand-300"
      >
        <span className="relative grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-moph-700 font-semibold text-white">
          {initials}
          {pending > 0 && (
            <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-flag-red px-1 text-[10px] text-white">
              {pending}
            </span>
          )}
        </span>
        <span className="hidden max-w-32 truncate font-medium text-slate-700 md:block">{user.displayName}</span>
        <ChevronDown className="h-4 w-4 text-slate-400" />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10">
          <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
            <div className="truncate font-medium text-slate-800">{user.displayName}</div>
            <div className="text-xs text-slate-500">
              @{user.username} · {t.roles[user.role]}
            </div>
          </div>
          <div className="p-1.5 text-sm" onClick={() => setOpen(false)}>
            {staff && (
              <Link href="/admin" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-slate-700 hover:bg-brand-50">
                <ShieldCheck className="h-4 w-4 text-brand-600" /> {t.nav.admin}
                {pending > 0 && <span className="chip ml-auto bg-red-50 text-flag-red">{pending}</span>}
              </Link>
            )}
            <Link href="/me" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-slate-700 hover:bg-brand-50">
              <ClipboardList className="h-4 w-4 text-brand-600" /> {t.nav.me}
            </Link>
            <Link href="/submit/meeting" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-slate-700 hover:bg-brand-50">
              <FilePlus2 className="h-4 w-4 text-brand-600" /> {t.nav.submitMeeting}
            </Link>
            <Link href="/submit/contact" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-slate-700 hover:bg-brand-50">
              <Building2 className="h-4 w-4 text-brand-600" /> {t.nav.submitContact}
            </Link>
            <Link href="/dashboard" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-slate-700 hover:bg-brand-50">
              <LayoutDashboard className="h-4 w-4 text-brand-600" /> {t.nav.dashboard}
            </Link>
          </div>
          {/* อยู่นอก div ที่ปิดเมนูเมื่อคลิก — ถ้าปิดเมนูก่อน ฟอร์มจะถูกถอดออกและไม่ถูกส่ง */}
          <form action={logout} className="border-t border-slate-100 p-1.5 text-sm">
            <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-slate-600 hover:bg-red-50 hover:text-flag-red">
              <LogOut className="h-4 w-4" /> {t.nav.logout}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
