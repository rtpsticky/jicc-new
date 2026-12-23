import Image from "next/image";
import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { withBase } from "@/lib/base-path";

export default function AuthShell({ title, subtitle, children, points }: { title: string; subtitle: string; children: ReactNode; points: string[] }) {
  return (
    <div className="container-page grid gap-10 py-10 md:py-16 lg:grid-cols-2 lg:items-center">
      <div className="relative hidden overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-900 to-moph-900 p-10 text-white shadow-xl lg:block">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-brand-400/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-moph-500/20 blur-2xl" />
        <div className="relative">
          <div className="inline-block rounded-2xl bg-white p-3 shadow-lg">
            <Image src={withBase("/logo.png")} alt="" width={96} height={96} className="h-24 w-24" />
          </div>
          <h2 className="mt-6 text-2xl font-semibold leading-snug">MOPH Border Health Learning Center</h2>
          <p className="mt-1 text-brand-100">ศูนย์เรียนรู้ทางการแพทย์และสาธารณสุขชายแดน และพื้นที่เฉพาะ</p>
          <ul className="mt-8 space-y-3">
            {points.map((p) => (
              <li key={p} className="flex gap-3 text-sm text-brand-50">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-moph-200" />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-1 text-slate-600">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
