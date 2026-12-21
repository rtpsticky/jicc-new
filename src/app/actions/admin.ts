"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { Prisma, type Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertRole, hashPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { isLookupTable, type LookupTable } from "@/lib/lookups";
import { OTHER_FIELDS, splitOther } from "@/lib/other-fields";

export type ActionResult = { ok?: boolean; error?: string; message?: string } | undefined;

const done = (paths: string[] = []) => {
  for (const p of paths) revalidatePath(p);
  revalidatePath("/", "layout");
};

// ------------------------------------------------------------------ ตรวจอนุมัติ / ลบ
export async function reviewRecord(entity: "meeting" | "contact", id: number, decision: "approved" | "rejected", note?: string): Promise<ActionResult> {
  const u = await assertRole("editor");
  const data = { status: decision, reviewNote: decision === "rejected" ? note?.trim() || null : null, reviewedById: u.id, reviewedAt: new Date() };
  if (entity === "meeting") await prisma.meeting.update({ where: { id }, data });
  else await prisma.contact.update({ where: { id }, data });
  await audit(u.id, decision === "approved" ? "approve" : "reject", entity, id, note ? { note } : undefined);
  done(["/admin/review"]);
  return { ok: true };
}

export async function deleteRecord(entity: "meeting" | "contact", id: number): Promise<ActionResult> {
  const u = await assertRole("admin");
  if (entity === "meeting") await prisma.meeting.update({ where: { id }, data: { deletedAt: new Date() } });
  else await prisma.contact.update({ where: { id }, data: { deletedAt: new Date() } });
  await audit(u.id, "delete", entity, id);
  done();
  return { ok: true };
}

export async function restoreRecord(entity: "meeting" | "contact", id: number): Promise<ActionResult> {
  const u = await assertRole("admin");
  if (entity === "meeting") await prisma.meeting.update({ where: { id }, data: { deletedAt: null } });
  else await prisma.contact.update({ where: { id }, data: { deletedAt: null } });
  await audit(u.id, "restore", entity, id);
  done();
  return { ok: true };
}

// ------------------------------------------------------------------ ตัวเลือก (Master data)
// Prisma delegate ของแต่ละตาราง — ใช้ร่วมกันแบบ generic
type Delegate = {
  findMany: (a?: unknown) => Promise<{ id: number; sortOrder: number }[]>;
  findUnique: (a: unknown) => Promise<{ id: number; sortOrder: number; isActive: boolean } | null>;
  create: (a: unknown) => Promise<{ id: number }>;
  update: (a: unknown) => Promise<unknown>;
  delete: (a: unknown) => Promise<unknown>;
  aggregate: (a: unknown) => Promise<{ _max: { sortOrder: number | null } }>;
};
const delegate = (t: LookupTable) => (prisma as unknown as Record<LookupTable, Delegate>)[t];

function lookupData(table: LookupTable, fd: FormData) {
  const nameEn = String(fd.get("nameEn") ?? "").trim();
  const nameTh = String(fd.get("nameTh") ?? "").trim() || null;
  const data: Record<string, unknown> = { nameEn, nameTh };
  if (table === "workArea") data.country = fd.get("country") === "Myanmar" ? "Myanmar" : "Thailand";
  if (table === "organizationType") {
    const c = String(fd.get("mapColor") ?? "").trim();
    data.mapColor = /^#[0-9a-fA-F]{6}$/.test(c) ? c : null;
  }
  if (table === "organization") {
    const t = parseInt(String(fd.get("organizationTypeId") ?? ""), 10);
    const c = parseInt(String(fd.get("contactId") ?? ""), 10);
    data.organizationTypeId = Number.isFinite(t) ? t : null;
    data.contactId = Number.isFinite(c) ? c : null;
  }
  return data;
}

export async function saveLookup(table: string, id: number | null, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const u = await assertRole("admin");
  if (!isLookupTable(table)) return { error: "ไม่พบตาราง" };
  const data = lookupData(table, fd);
  if (!data.nameEn) return { error: "กรุณากรอกชื่อภาษาอังกฤษ" };
  const d = delegate(table);
  try {
    if (id) {
      await d.update({ where: { id }, data });
      await audit(u.id, "update", `lookup:${table}`, id, data as Prisma.InputJsonObject);
    } else {
      const max = await d.aggregate({ _max: { sortOrder: true } });
      const created = await d.create({ data: { ...data, sortOrder: (max._max.sortOrder ?? 0) + 1 } });
      await audit(u.id, "create", `lookup:${table}`, created.id, data as Prisma.InputJsonObject);
    }
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "มีชื่อภาษาอังกฤษนี้อยู่แล้ว" };
    console.error(e);
    return { error: "บันทึกไม่สำเร็จ" };
  }
  done([`/admin/lookups/${table}`]);
  return { ok: true, message: "บันทึกแล้ว" };
}

export async function toggleLookup(table: string, id: number): Promise<ActionResult> {
  const u = await assertRole("admin");
  if (!isLookupTable(table)) return { error: "ไม่พบตาราง" };
  const d = delegate(table);
  const row = await d.findUnique({ where: { id } });
  if (!row) return { error: "ไม่พบรายการ" };
  await d.update({ where: { id }, data: { isActive: !row.isActive } });
  await audit(u.id, row.isActive ? "deactivate" : "activate", `lookup:${table}`, id);
  done([`/admin/lookups/${table}`]);
  return { ok: true };
}

export async function moveLookup(table: string, id: number, dir: -1 | 1): Promise<ActionResult> {
  await assertRole("admin");
  if (!isLookupTable(table)) return { error: "ไม่พบตาราง" };
  const d = delegate(table);
  const rows = await d.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { id: true, sortOrder: true } });
  const i = rows.findIndex((r) => r.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= rows.length) return { ok: true };
  [rows[i], rows[j]] = [rows[j], rows[i]];
  await prisma.$transaction(rows.map((r, k) => d.update({ where: { id: r.id }, data: { sortOrder: k + 1 } }) as Prisma.PrismaPromise<unknown>));
  done([`/admin/lookups/${table}`]);
  return { ok: true };
}

export async function deleteLookup(table: string, id: number): Promise<ActionResult> {
  const u = await assertRole("admin");
  if (!isLookupTable(table)) return { error: "ไม่พบตาราง" };
  try {
    await delegate(table).delete({ where: { id } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && (e.code === "P2003" || e.code === "P2014")) {
      return { error: "ตัวเลือกนี้ถูกใช้ในข้อมูลแล้ว — ใช้ “ปิดใช้งาน” แทน เพื่อให้ข้อมูลเก่ายังแสดงชื่อเดิม" };
    }
    throw e;
  }
  await audit(u.id, "delete", `lookup:${table}`, id);
  done([`/admin/lookups/${table}`]);
  return { ok: true };
}

// ------------------------------------------------------------------ เปลี่ยนคำตอบ "อื่น ๆ" เป็นตัวเลือก


export async function promoteOther(
  entity: "meeting" | "contact",
  field: string,
  value: string,
  _: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  const u = await assertRole("admin");
  const map = OTHER_FIELDS[entity] as Record<string, LookupTable>;
  const table = map[field];
  if (!table) return { error: "ไม่รองรับช่องนี้" };

  // ใช้ตัวเลือกที่มีอยู่ หรือสร้างใหม่
  let optionId = parseInt(String(fd.get("existingId") ?? ""), 10);
  if (!Number.isFinite(optionId)) {
    const data = lookupData(table, fd);
    if (!data.nameEn) return { error: "กรุณากรอกชื่อภาษาอังกฤษของตัวเลือกใหม่" };
    if (table === "organizationType" && !data.mapColor) data.mapColor = "#64748b";
    const d = delegate(table);
    try {
      const max = await d.aggregate({ _max: { sortOrder: true } });
      optionId = (await d.create({ data: { ...data, sortOrder: (max._max.sortOrder ?? 0) + 1 } })).id;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "มีตัวเลือกชื่อนี้อยู่แล้ว — เลือกจาก “ตัวเลือกที่มีอยู่” แทน" };
      throw e;
    }
  }

  const target = value.trim().toLowerCase();
    let moved = 0;

  if (entity === "meeting") {
    const rows = await prisma.meeting.findMany({ select: { id: true, otherAnswers: true } });
    for (const r of rows) {
      const o = { ...(r.otherAnswers as Record<string, string>) };
      const parts = splitOther(o[field] ?? "");
      const keep = parts.filter((p) => p.toLowerCase() !== target);
      if (keep.length === parts.length && (o[field] ?? "").trim().toLowerCase() !== target) continue;
      if ((o[field] ?? "").trim().toLowerCase() === target) keep.length = 0;
      if (keep.length) o[field] = keep.join(", ");
      else delete o[field];
      await prisma.$transaction(async (tx) => {
        await tx.meeting.update({ where: { id: r.id }, data: { otherAnswers: o } });
        const k = { meetingId: r.id };
        if (field === "organizer_type") await tx.meeting.update({ where: { id: r.id }, data: { organizerTypeId: optionId } });
        if (field === "participants") await tx.meetingParticipant.upsert({ where: { meetingId_organizationId: { ...k, organizationId: optionId } }, create: { ...k, organizationId: optionId }, update: {} });
        if (field === "work_area") await tx.meetingWorkArea.upsert({ where: { meetingId_workAreaId: { ...k, workAreaId: optionId } }, create: { ...k, workAreaId: optionId }, update: {} });
        if (field === "target_group") await tx.meetingTargetGroup.upsert({ where: { meetingId_targetGroupId: { ...k, targetGroupId: optionId } }, create: { ...k, targetGroupId: optionId }, update: {} });
        if (field === "disease_group") await tx.meetingDiseaseGroup.upsert({ where: { meetingId_diseaseGroupId: { ...k, diseaseGroupId: optionId } }, create: { ...k, diseaseGroupId: optionId }, update: {} });
        if (field === "scope") await tx.meetingScope.upsert({ where: { meetingId_scopeId: { ...k, scopeId: optionId } }, create: { ...k, scopeId: optionId }, update: {} });
      });
      moved++;
    }
  } else {
    const rows = await prisma.contact.findMany({ select: { id: true, otherAnswers: true } });
    for (const r of rows) {
      const o = { ...(r.otherAnswers as Record<string, string>) };
      const parts = splitOther(o[field] ?? "");
      const keep = parts.filter((p) => p.toLowerCase() !== target);
      if (keep.length === parts.length && (o[field] ?? "").trim().toLowerCase() !== target) continue;
      if ((o[field] ?? "").trim().toLowerCase() === target) keep.length = 0;
      if (keep.length) o[field] = keep.join(", ");
      else delete o[field];
      await prisma.$transaction(async (tx) => {
        await tx.contact.update({ where: { id: r.id }, data: { otherAnswers: o } });
        const k = { contactId: r.id };
        if (field === "organization_type") await tx.contact.update({ where: { id: r.id }, data: { organizationTypeId: optionId } });
        if (field === "invite_mechanism") await tx.contactInviteMechanism.upsert({ where: { contactId_inviteMechanismId: { ...k, inviteMechanismId: optionId } }, create: { ...k, inviteMechanismId: optionId }, update: {} });
        if (field === "work_area") await tx.contactWorkArea.upsert({ where: { contactId_workAreaId: { ...k, workAreaId: optionId } }, create: { ...k, workAreaId: optionId }, update: {} });
        if (field === "target_group") await tx.contactTargetGroup.upsert({ where: { contactId_targetGroupId: { ...k, targetGroupId: optionId } }, create: { ...k, targetGroupId: optionId }, update: {} });
        if (field === "disease_group") await tx.contactDiseaseGroup.upsert({ where: { contactId_diseaseGroupId: { ...k, diseaseGroupId: optionId } }, create: { ...k, diseaseGroupId: optionId }, update: {} });
        if (field === "scope") await tx.contactScope.upsert({ where: { contactId_scopeId: { ...k, scopeId: optionId } }, create: { ...k, scopeId: optionId }, update: {} });
        if (field === "topic") await tx.contactTopic.upsert({ where: { contactId_topicCollaborationId: { ...k, topicCollaborationId: optionId } }, create: { ...k, topicCollaborationId: optionId }, update: {} });
      });
      moved++;
    }
  }

  await audit(u.id, "promote_other", `lookup:${table}`, optionId, { entity, field, value, moved });
  done(["/admin/other-answers"]);
  return { ok: true, message: `ย้ายไปเป็นตัวเลือกแล้ว ${moved} รายการ` };
}

// ------------------------------------------------------------------ ผู้ใช้
const ROLES: Role[] = ["admin", "editor", "member"];

export async function setUserRole(id: number, role: Role): Promise<ActionResult> {
  const u = await assertRole("admin");
  if (!ROLES.includes(role)) return { error: "บทบาทไม่ถูกต้อง" };
  if (id === u.id) return { error: "ไม่สามารถเปลี่ยนบทบาทของตัวเองได้" };
  await prisma.user.update({ where: { id }, data: { role } });
  await audit(u.id, "set_role", "user", id, { role });
  done(["/admin/users"]);
  return { ok: true };
}

export async function toggleUserActive(id: number): Promise<ActionResult> {
  const u = await assertRole("admin");
  if (id === u.id) return { error: "ไม่สามารถปิดบัญชีของตัวเองได้" };
  const t = await prisma.user.findUniqueOrThrow({ where: { id } });
  await prisma.user.update({ where: { id }, data: { isActive: !t.isActive } });
  if (t.isActive) await prisma.session.deleteMany({ where: { userId: id } });
  await audit(u.id, t.isActive ? "deactivate" : "activate", "user", id);
  done(["/admin/users"]);
  return { ok: true };
}

export async function resetUserPassword(id: number): Promise<ActionResult> {
  const u = await assertRole("admin");
  const temp = randomBytes(6).toString("base64url");
  await prisma.user.update({ where: { id }, data: { passwordHash: await hashPassword(temp) } });
  await prisma.session.deleteMany({ where: { userId: id } });
  await audit(u.id, "reset_password", "user", id);
  return { ok: true, message: temp };
}

export async function createUser(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const u = await assertRole("admin");
  const username = String(fd.get("username") ?? "").trim().toLowerCase();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const displayName = String(fd.get("displayName") ?? "").trim();
  const organization = String(fd.get("organization") ?? "").trim() || null;
  const role = String(fd.get("role") ?? "editor") as Role;
  if (!/^[a-z0-9._-]{4,32}$/.test(username)) return { error: "ชื่อผู้ใช้ใช้ a-z, 0-9, . _ - ความยาว 4–32" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "อีเมลไม่ถูกต้อง" };
  if (displayName.length < 2) return { error: "กรุณากรอกชื่อ" };
  if (!ROLES.includes(role)) return { error: "บทบาทไม่ถูกต้อง" };
  const temp = randomBytes(6).toString("base64url");
  try {
    const created = await prisma.user.create({ data: { username, email, displayName, organization, role, passwordHash: await hashPassword(temp) } });
    await audit(u.id, "create", "user", created.id, { role });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "ชื่อผู้ใช้หรืออีเมลนี้มีอยู่แล้ว" };
    throw e;
  }
  done(["/admin/users"]);
  return { ok: true, message: `สร้างผู้ใช้ ${username} แล้ว — รหัสผ่านชั่วคราว: ${temp}` };
}
