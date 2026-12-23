import Image from "next/image";
import Link from "next/link";
import { getT } from "@/lib/i18n";
import { withBase } from "@/lib/base-path";

export default async function Footer() {
  const { t, lang } = await getT();
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="container-page grid gap-8 py-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex gap-4">
          <Image src={withBase("/logo.png")} alt="" width={64} height={64} className="h-16 w-16 shrink-0" />
          <div>
            <div className="font-semibold text-moph-800">MOPH Border Health Learning Center</div>
            <div className="text-sm text-slate-600">ศูนย์เรียนรู้ทางการแพทย์และสาธารณสุขชายแดน และพื้นที่เฉพาะ</div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">{t.appFull}</p>
          </div>
        </div>
        <div>
          <div className="mb-3 text-sm font-semibold text-slate-800">{lang === "th" ? "ข้อมูล" : "Explore"}</div>
          <ul className="space-y-2 text-sm text-slate-600">
            <li><Link className="hover:text-brand-700" href="/meetings">{t.nav.meetings}</Link></li>
            <li><Link className="hover:text-brand-700" href="/network">{t.nav.network}</Link></li>
            <li><Link className="hover:text-brand-700" href="/dashboard">{t.nav.dashMeetings}</Link></li>
            <li><Link className="hover:text-brand-700" href="/dashboard/network">{t.nav.dashNetwork}</Link></li>
          </ul>
        </div>
        <div>
          <div className="mb-3 text-sm font-semibold text-slate-800">{lang === "th" ? "ร่วมส่งข้อมูล" : "Contribute"}</div>
          <ul className="space-y-2 text-sm text-slate-600">
            <li><Link className="hover:text-brand-700" href="/submit/meeting">{t.nav.submitMeeting}</Link></li>
            <li><Link className="hover:text-brand-700" href="/submit/contact">{t.nav.submitContact}</Link></li>
            <li><Link className="hover:text-brand-700" href="/register">{t.nav.register}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear() + (lang === "th" ? 543 : 0)} Ministry of Public Health · Joint Border Health Cooperation (JICC)
      </div>
    </footer>
  );
}
