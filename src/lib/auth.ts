import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { Role, User } from "@prisma/client";
import { prisma } from "./prisma";
import { COOKIE_PATH } from "@/lib/base-path";

export const SESSION_COOKIE = "jicc_session";
const SESSION_DAYS = 14;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export const hashPassword = (pw: string) => bcrypt.hash(pw, 12);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await prisma.session.create({ data: { id: sha256(token), userId, expiresAt } });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: COOKIE_PATH,
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { id: sha256(token) } });
  jar.delete({ name: SESSION_COOKIE, path: COOKIE_PATH });
}

export type SessionUser = Pick<User, "id" | "username" | "email" | "displayName" | "organization" | "phone" | "role">;

/** ผู้ใช้ปัจจุบัน (ต่อ 1 request) — null ถ้าไม่ได้ล็อกอิน/บัญชีถูกปิด */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const s = await prisma.session.findUnique({
    where: { id: sha256(token) },
    include: {
      user: {
        select: { id: true, username: true, email: true, displayName: true, organization: true, phone: true, role: true, isActive: true },
      },
    },
  });
  if (!s || s.expiresAt < new Date() || !s.user.isActive) return null;
  const { isActive: _a, ...user } = s.user;
  void _a;
  return user;
});

const RANK: Record<Role, number> = { member: 1, editor: 2, admin: 3 };
export const hasRole = (u: Pick<SessionUser, "role"> | null, min: Role) => !!u && RANK[u.role] >= RANK[min];
export const isStaff = (u: Pick<SessionUser, "role"> | null) => hasRole(u, "editor");

export async function requireUser(next?: string) {
  const u = await getUser();
  if (!u) redirect(`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  return u;
}

export async function requireRole(min: Role) {
  const u = await getUser();
  if (!u) redirect("/login");
  if (!hasRole(u, min)) redirect("/?denied=1");
  return u;
}

/** สำหรับ server action — โยน error แทน redirect */
export async function assertRole(min: Role) {
  const u = await getUser();
  if (!hasRole(u, min)) throw new Error("FORBIDDEN");
  return u!;
}
