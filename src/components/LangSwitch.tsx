"use client";

import { useTransition } from "react";
import { setLang } from "@/app/actions/auth";
import { cn, type Lang } from "@/lib/utils";

export default function LangSwitch({ lang }: { lang: Lang }) {
  const [pending, start] = useTransition();
  return (
    <div className={cn("flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium", pending && "opacity-60")}>
      {(["th", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => l !== lang && start(() => setLang(l))}
          className={cn(
            "rounded-md px-2 py-1 uppercase transition",
            l === lang ? "bg-white text-brand-700 shadow-sm" : "text-slate-500 hover:text-slate-800",
          )}
          aria-pressed={l === lang}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
