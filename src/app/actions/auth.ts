"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, destroySession, getUser, hashPassword, verifyPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { COOKIE_PATH } from "@/lib/base-path";

export type FormState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> } | undefined;

const safeNext = (n: FormDataEntryValue | null) => {
  const s = typeof n === "string" ? n : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
};

export async function setLang(lang: "th" | "en") {
  (await cookies()).set("lang", lang === "en" ? "en" : "th", { path: COOKIE_PATH, maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const username = String(fd.get("username") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!username || !password) return { error: "กรุณากรอกชื่อผู้ใช้และรหัสผ่าน" };

  const user = await prisma.user.findFirst({ where: { OR: [{ username }, { email: username }] } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" };
  }
  if (!user.isActive) return { error: "บัญชีนี้ถูกปิดใช้งาน กรุณาติดต่อผู้ดูแลระบบ" };

  await createSession(user.id);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit(user.id, "login", "user", user.id);
  const next = safeNext(fd.get("next"));
  redirect(next === "/" && user.role !== "member" ? "/admin" : next);
}

const registerSchema = z
  .object({
    displayName: z.string().trim().min(2, "กรุณากรอกชื่อ–นามสกุล").max(120),
    organization: z.string().trim().min(2, "กรุณากรอกชื่อหน่วยงาน").max(200),
    phone: z.string().trim().max(40).optional(),
    email: z.string().trim().toLowerCase().pipe(z.email("รูปแบบอีเมลไม่ถูกต้อง")),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9._-]{4,32}$/, "ใช้ a-z, 0-9, . _ - ความยาว 4–32 ตัวอักษร"),
    password: z.string().min(8, "รหัสผ่านอย่างน้อย 8 ตัวอักษร").max(100),
    confirm: z.string(),
    consent: z.literal("on", { error: "กรุณายอมรับเงื่อนไขการใช้ข้อมูล" }),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "รหัสผ่านไม่ตรงกัน" });

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { error: "กรุณาตรวจสอบข้อมูล", fieldErrors };
  }
  const d = parsed.data;
  const dup = await prisma.user.findFirst({ where: { OR: [{ username: d.username }, { email: d.email }] } });
  if (dup) {
    return {
      error: "มีบัญชีนี้อยู่แล้ว",
      fieldErrors: dup.username === d.username ? { username: "ชื่อผู้ใช้นี้ถูกใช้แล้ว" } : { email: "อีเมลนี้ถูกใช้แล้ว" },
    };
  }
  const user = await prisma.user.create({
    data: {
      username: d.username,
      email: d.email,
      displayName: d.displayName,
      organization: d.organization,
      phone: d.phone || null,
      passwordHash: await hashPassword(d.password),
      role: "member",
    },
  });
  await audit(user.id, "register", "user", user.id);
  await createSession(user.id);
  redirect("/me?welcome=1");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const u = await getUser();
  if (!u) return { error: "กรุณาเข้าสู่ระบบ" };
  const displayName = String(fd.get("displayName") ?? "").trim();
  const organization = String(fd.get("organization") ?? "").trim();
  const phone = String(fd.get("phone") ?? "").trim();
  if (displayName.length < 2) return { error: "กรุณากรอกชื่อ–นามสกุล" };
  await prisma.user.update({ where: { id: u.id }, data: { displayName, organization: organization || null, phone: phone || null } });
  revalidatePath("/me");
  return { ok: true };
}

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const u = await getUser();
  if (!u) return { error: "กรุณาเข้าสู่ระบบ" };
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
  if (!(await verifyPassword(current, user.passwordHash))) return { error: "รหัสผ่านปัจจุบันไม่ถูกต้อง" };
  if (next.length < 8) return { error: "รหัสผ่านใหม่อย่างน้อย 8 ตัวอักษร" };
  if (next !== confirm) return { error: "รหัสผ่านใหม่ไม่ตรงกัน" };
  await prisma.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(next) } });
  await audit(u.id, "change_password", "user", u.id);
  return { ok: true };
}
