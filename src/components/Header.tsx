import Image from "next/image";
import Link from "next/link";
import { getUser, isStaff } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { prisma } from "@/lib/prisma";
import NavLinks from "./NavLinks";
import UserMenu from "./UserMenu";
import LangSwitch from "./LangSwitch";
import MobileNav from "./MobileNav";
import { withBase } from "@/lib/base-path";

export default async function Header() {
  const [{ lang, t }, user] = await Promise.all([getT(), getUser()]);
  const pending = isStaff(user)
    ? (await prisma.meeting.count({ where: { status: "pending", deletedAt: null } })) +
      (await prisma.contact.count({ where: { status: "pending", deletedAt: null } }))
    : 0;

  const links = [
    { href: "/", label: t.nav.home },
    { href: "/search", label: t.nav.search },
    { href: "/meetings", label: t.nav.meetings },
    { href: "/network", label: t.nav.network },
    { href: "/dashboard", label: t.nav.dashboard },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-lg">
      {/* แถบสีธงชาติบาง ๆ ตามโลโก้ */}
      <div className="flex h-1">
        <div className="flex-1 bg-brand-500" />
        <div className="w-16 bg-flag-red" />
        <div className="w-10 bg-flag-blue" />
        <div className="w-16 bg-flag-red" />
      </div>
      <div className="container-page flex h-16 items-center gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <Image src={withBase("/logo.png")} alt="MOPH Border Health Learning Center" width={44} height={44} className="h-11 w-11" priority />
          <div className="hidden leading-tight sm:block">
            <div className="text-[15px] font-semibold text-brand-800">
              JICC <span className="text-moph-700">Border Health</span>
            </div>
            <div className="text-[11px] text-slate-500">{t.orgName}</div>
          </div>
        </Link>

        <NavLinks links={links} />

        <div className="ml-auto flex items-center gap-2">
          <LangSwitch lang={lang} />
          {user ? (
            <UserMenu user={user} lang={lang} pending={pending} />
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link href="/login" className="btn btn-ghost">
                {t.nav.login}
              </Link>
              <Link href="/register" className="btn btn-primary">
                {t.nav.register}
              </Link>
            </div>
          )}
          <MobileNav links={links} loggedIn={!!user} lang={lang} />
        </div>
      </div>
    </header>
  );
}
