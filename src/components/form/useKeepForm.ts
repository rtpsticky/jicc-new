"use client";

import { useActionState, useEffect, useTransition, type FormEvent } from "react";

/** ส่ง Server Action โดยไม่ให้ React รีเซ็ตฟอร์ม (ผู้ใช้ไม่เสียข้อมูลเมื่อตรวจไม่ผ่าน) */
export function useKeepForm<S>(action: (state: Awaited<S>, fd: FormData) => Promise<S>, initial: Awaited<S>) {
  const [state, run, pending] = useActionState<S, FormData>(action, initial);
  const [, start] = useTransition();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(() => run(fd));
  };
  useEffect(() => {
    // เลื่อนไปยังช่องแรกที่ผิด
    if (state && typeof state === "object" && "error" in state) {
      const el = document.querySelector('[data-error="true"]') ?? document.querySelector("[data-form-error]");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [state]);
  return { state, onSubmit, pending };
}
