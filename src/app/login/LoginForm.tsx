"use client";

import { useActionState } from "react";
import { AlertCircle, Lock, User } from "lucide-react";
import { login } from "@/app/actions/auth";
import SubmitButton from "@/components/SubmitButton";

export default function LoginForm({ next, labels }: { next: string; labels: Record<string, string> }) {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      {state?.error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> {state.error}
        </div>
      )}
      <div>
        <label className="label" htmlFor="username">{labels.username}</label>
        <div className="relative">
          <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input id="username" name="username" autoComplete="username" required className="input pl-10" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="password">{labels.password}</label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input id="password" name="password" type="password" autoComplete="current-password" required className="input pl-10" />
        </div>
      </div>
      <SubmitButton className="w-full py-3" pendingText="…">{labels.submit}</SubmitButton>
    </form>
  );
}
