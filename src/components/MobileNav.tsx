"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { dicts } from "@/lib/dict";
import { cn, type Lang } from "@/lib/utils";
import { isActive } from "./NavLinks";

export default function MobileNav({
  links,
  loggedIn,
  lang,
}: {
  links: { href: string; label: string }[];
  loggedIn: boolean;
  lang: Lang;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const t = dicts[lang];
  return (
    <div className="lg:hidden">
      <button type="button" className="btn btn-ghost px-2.5" onClick={() => setOpen((o) => !o)} aria-label="menu">
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full border-b border-slate-200 bg-white shadow-lg" onClick={() => setOpen(false)}>
          <nav className="container-page grid gap-1 py-3">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-lg px-3 py-2.5 font-medium",
                  isActive(pathname, l.href) ? "bg-brand-50 text-brand-700" : "text-slate-700 hover:bg-slate-50",
                )}
              >
                {l.label}
              </Link>
            ))}
            {!loggedIn && (
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                <Link href="/login" className="btn btn-secondary">
                  {t.nav.login}
                </Link>
                <Link href="/register" className="btn btn-primary">
                  {t.nav.register}
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}
