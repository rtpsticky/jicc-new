"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma, type RecordStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getUser, isStaff } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { removeUpload, saveUpload, type Saved } from "@/lib/storage";

export type SaveState = { error?: string; fieldErrors?: Record<string, string>; duplicate?: { id: number; name: string } } | undefined;

// ------------------------------------------------------------------ helpers
const str = (fd: FormData, k: string, max = 5000): string | null => {
  const v = fd.get(k);
  if (typeof v !== "string") return null;
  const s = v.trim().slice(0, max);
  return s === "" ? null : s;
};
const ints = (fd: FormData, k: string) =>
  [...new Set(fd.getAll(k).map((v) => parseInt(String(v), 10)).filter((n) => Number.isFinite(n) && n > 0))];
const single = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? "");
  const id = parseInt(v, 10);
  return { id: Number.isFinite(id) && id > 0 ? id : null, other: v === "other" ? str(fd, `${k}_other`, 500) : null };
};
const files = (fd: FormData, k: string) => fd.getAll(k).filter((f): f is File => f instanceof File && f.size > 0);

function buildOther(pairs: Record<string, string | null>): Prisma.InputJsonObject {
  const o: Record<string, string> = {};
  for (const [k, v] of Object.entries(pairs)) if (v) o[k] = v;
  return o;
}

const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9ก-๙]/g, "");

// ------------------------------------------------------------------ meeting
export async function saveMeeting(_: SaveState, fd: FormData): Promise<SaveState> {
  const user = await getUser();
  if (!user) return { error: "กรุณาเข้าสู่ระบบก่อนส่งข้อมูล" };
  const staff = isStaff(user);
  const id = parseInt(String(fd.get("id") ?? ""), 10) || null;

  let existing: { id: number; createdById: number | null; status: RecordStatus; deletedAt: Date | null } | null = null;
  if (id) {
    existing = await prisma.meeting.findUnique({ where: { id }, select: { id: true, createdById: true, status: true, deletedAt: true } });
    if (!existing || existing.deletedAt) return { error: "ไม่พบข้อมูลการประชุม" };
    if (!staff && (existing.createdById !== user.id || existing.status === "approved")) return { error: "คุณไม่มีสิทธิ์แก้ไขรายการนี้" };
  }

  const e: Record<string, string> = {};
  const meetingName = str(fd, "meetingName", 300);
  if (!meetingName) e.meetingName = "กรุณากรอกชื่อการประชุม";
  const dateStr = str(fd, "meetingDate");
  const meetingDate = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? new Date(dateStr + "T00:00:00Z") : null;
  if (!meetingDate) e.meetingDate = "กรุณาระบุวันที่ประชุม";
  const format = single(fd, "meetingFormatId");
  if (!format.id) e.meetingFormatId = "กรุณาเลือกรูปแบบการประชุม";
  const duration = single(fd, "meetingDurationId");
  if (!duration.id) e.meetingDurationId = "กรุณาเลือกระยะเวลา";
  const otype = single(fd, "organizerTypeId");
  if (!otype.id && !otype.other) e.organizerTypeId = "กรุณาเลือกชนิดผู้จัด";
  const organizer = single(fd, "organizerId");
  if (!organizer.id && !organizer.other) e.organizerId = "กรุณาเลือกผู้จัด หรือระบุชื่อผู้จัด";
  const participants = ints(fd, "participants");
  const participantsOther = str(fd, "participants_other", 1000);
  const notSure = fd.get("participantsNotSure") === "1";
  if (!participants.length && !participantsOther && !notSure) e.participants = "กรุณาเลือกผู้เข้าร่วมประชุมอย่างน้อย 1 รายการ";
  const pnRaw = str(fd, "participantsNumber");
  const participantsNumber = pnRaw != null && /^\d+$/.test(pnRaw) ? parseInt(pnRaw, 10) : null;
  if (pnRaw == null) e.participantsNumber = "กรุณากรอกจำนวนผู้เข้าร่วม";
  else if (participantsNumber == null || participantsNumber > 1_000_000) e.participantsNumber = "กรอกเป็นตัวเลขจำนวนเต็มเท่านั้น";
  const objective = str(fd, "objective", 10000);
  if (!objective) e.objective = "กรุณากรอกวัตถุประสงค์";

  const multi = (k: string, label: string) => {
    const ids = ints(fd, k);
    const other = str(fd, `${k}_other`, 1000);
    if (!ids.length && !other) e[k] = `กรุณาเลือก${label}อย่างน้อย 1 รายการ`;
    return { ids, other };
  };
  const area = multi("workArea", "พื้นที่");
  const target = multi("targetGroup", "กลุ่มเป้าหมาย");
  const disease = multi("diseaseGroup", "กลุ่มโรค");
  const scope = multi("scope", "ขอบเขต");

  if (Object.keys(e).length) return { error: "กรุณาตรวจสอบข้อมูลที่ไฮไลต์", fieldErrors: e };

  // ไฟล์แนบ
  const saved: (Saved & { kind: "image" | "conclusion_file" })[] = [];
  try {
    for (const f of files(fd, "images")) saved.push({ ...(await saveUpload(f, "image")), kind: "image" });
    for (const f of files(fd, "conclusionFiles")) saved.push({ ...(await saveUpload(f, "conclusion_file")), kind: "conclusion_file" });
  } catch (err) {
    await Promise.all(saved.map((s) => removeUpload(s.storageKey)));
    return { error: (err as Error).message };
  }
  const removeIds = ints(fd, "removeAttachment");

  const status: RecordStatus = staff ? "approved" : "pending";
  const data = {
    meetingName: meetingName!,
    meetingDate: meetingDate!,
    meetingFormatId: format.id!,
    meetingDurationId: duration.id!,
    organizerTypeId: otype.id,
    organizerId: organizer.id,
    organizerOther: organizer.id ? null : organizer.other,
    participantsNumber,
    participantsNotSure: notSure,
    objective: objective!,
    conclusion: str(fd, "conclusion", 20000),
    remark: str(fd, "remark", 5000),
    otherAnswers: buildOther({
      organizer_type: otype.id ? null : otype.other,
      participants: participantsOther,
      work_area: area.other,
      target_group: target.other,
      disease_group: disease.other,
      scope: scope.other,
    }),
    status,
    reviewNote: null,
    reviewedById: staff ? user.id : null,
    reviewedAt: staff ? new Date() : null,
  };
  const relations = {
    participants: { create: participants.map((organizationId) => ({ organizationId })) },
    workAreas: { create: area.ids.map((workAreaId) => ({ workAreaId })) },
    targetGroups: { create: target.ids.map((targetGroupId) => ({ targetGroupId })) },
    diseaseGroups: { create: disease.ids.map((diseaseGroupId) => ({ diseaseGroupId })) },
    scopes: { create: scope.ids.map((scopeId) => ({ scopeId })) },
  };
  const newAttachments = saved.map((s) => ({
    kind: s.kind,
    storageKey: s.storageKey,
    mimeType: s.mimeType,
    sizeBytes: s.sizeBytes,
    originalName: s.originalName,
    uploadedById: user.id,
  }));

  let meetingId: number;
  try {
    if (existing) {
      const removed = await prisma.attachment.findMany({ where: { id: { in: removeIds }, meetingId: existing.id } });
      await prisma.$transaction([
        prisma.meetingParticipant.deleteMany({ where: { meetingId: existing.id } }),
        prisma.meetingWorkArea.deleteMany({ where: { meetingId: existing.id } }),
        prisma.meetingTargetGroup.deleteMany({ where: { meetingId: existing.id } }),
        prisma.meetingDiseaseGroup.deleteMany({ where: { meetingId: existing.id } }),
        prisma.meetingScope.deleteMany({ where: { meetingId: existing.id } }),
        prisma.attachment.deleteMany({ where: { id: { in: removed.map((r) => r.id) } } }),
        prisma.meeting.update({ where: { id: existing.id }, data: { ...data, ...relations, attachments: { create: newAttachments } } }),
      ]);
      await Promise.all(removed.filter((r) => r.storageKey).map((r) => removeUpload(r.storageKey!)));
      meetingId = existing.id;
      await audit(user.id, "update", "meeting", meetingId);
    } else {
      const m = await prisma.meeting.create({
        data: {
          ...data,
          ...relations,
          attachments: { create: newAttachments },
          submittedByEmail: user.email,
          submittedAt: new Date(),
          createdById: user.id,
        },
      });
      meetingId = m.id;
      await audit(user.id, "create", "meeting", meetingId);
    }
  } catch (err) {
    await Promise.all(saved.map((s) => removeUpload(s.storageKey)));
    console.error(err);
    return { error: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
  }

  revalidatePath("/", "layout");
  redirect(staff ? `/meetings/${meetingId}?saved=1` : "/me?sent=1");
}

// ------------------------------------------------------------------ contact
export async function saveContact(_: SaveState, fd: FormData): Promise<SaveState> {
  const user = await getUser();
  if (!user) return { error: "กรุณาเข้าสู่ระบบก่อนส่งข้อมูล" };
  const staff = isStaff(user);
  const id = parseInt(String(fd.get("id") ?? ""), 10) || null;

  let existing: { id: number; createdById: number | null; deletedAt: Date | null } | null = null;
  if (id) {
    existing = await prisma.contact.findUnique({ where: { id }, select: { id: true, createdById: true, deletedAt: true } });
    if (!existing || existing.deletedAt) return { error: "ไม่พบข้อมูลหน่วยงาน" };
    if (!staff && existing.createdById !== user.id) return { error: "คุณไม่มีสิทธิ์แก้ไขรายการนี้" };
  }

  const e: Record<string, string> = {};
  const nameEn = str(fd, "nameEn", 300);
  if (!nameEn) e.nameEn = "กรุณากรอกชื่อหน่วยงานภาษาอังกฤษ";
  const type = single(fd, "organizationTypeId");
  if (!type.id && !type.other) e.organizationTypeId = "กรุณาเลือกชนิดหน่วยงาน";
  const address = str(fd, "address", 2000);
  if (!address) e.address = "กรุณากรอกที่อยู่";
  const email = str(fd, "email", 200);
  if (email && !isEmail(email)) e.email = "รูปแบบอีเมลไม่ถูกต้อง";
  const website = str(fd, "website", 300);
  const lat = str(fd, "latitude");
  const lng = str(fd, "longitude");
  const latitude = lat ? Number(lat) : null;
  const longitude = lng ? Number(lng) : null;
  if ((lat && (!Number.isFinite(latitude) || Math.abs(latitude!) > 90)) || (lng && (!Number.isFinite(longitude) || Math.abs(longitude!) > 180))) {
    e.location = "พิกัดไม่ถูกต้อง";
  } else if ((lat && !lng) || (!lat && lng)) e.location = "กรุณากรอกทั้งละติจูดและลองจิจูด";

  const person = (p: "p" | "s") => ({
    nameTh: str(fd, `${p}_nameTh`, 200),
    nameEn: str(fd, `${p}_nameEn`, 200),
    phone: str(fd, `${p}_phone`, 60),
    email: str(fd, `${p}_email`, 200),
    lineId: str(fd, `${p}_lineId`, 100),
  });
  const primary = person("p");
  const secondary = person("s");
  if (!primary.nameTh && !primary.nameEn) e.primary = "กรุณากรอกชื่อผู้ประสานงานหลักอย่างน้อย 1 ภาษา";
  else if (!primary.phone && !primary.email) e.primary = "กรุณากรอกเบอร์โทรหรืออีเมลของผู้ประสานงานหลัก";
  else if (primary.email && !isEmail(primary.email)) e.primary = "อีเมลผู้ประสานงานหลักไม่ถูกต้อง";
  if (secondary.email && !isEmail(secondary.email)) e.secondary = "อีเมลผู้ประสานงานรองไม่ถูกต้อง";

  const multi = (k: string, label: string) => {
    const ids = ints(fd, k);
    const other = str(fd, `${k}_other`, 1000);
    if (!ids.length && !other) e[k] = `กรุณาเลือก${label}อย่างน้อย 1 รายการ`;
    return { ids, other };
  };
  const invite = multi("inviteMechanism", "กระบวนการเชิญประชุม");
  const area = multi("workArea", "พื้นที่");
  const target = multi("targetGroup", "กลุ่มเป้าหมาย");
  const disease = multi("diseaseGroup", "กลุ่มโรค");
  const scope = multi("scope", "หน้าที่");
  const topic = multi("topic", "ประเด็นความร่วมมือ");

  if (Object.keys(e).length) return { error: "กรุณาตรวจสอบข้อมูลที่ไฮไลต์", fieldErrors: e };

  // ตรวจหน่วยงานซ้ำจากชื่ออังกฤษ (ไม่สนตัวพิมพ์/เครื่องหมาย)
  if (fd.get("dupOk") !== "1") {
    const key = normName(nameEn!);
    const others = await prisma.contact.findMany({ where: { deletedAt: null, NOT: existing ? { id: existing.id } : undefined }, select: { id: true, nameEn: true } });
    const dup = others.find((o) => normName(o.nameEn) === key);
    if (dup) return { error: "พบหน่วยงานชื่อนี้ในระบบแล้ว", duplicate: { id: dup.id, name: dup.nameEn }, fieldErrors: { nameEn: "ชื่อซ้ำกับหน่วยงานที่มีอยู่" } };
  }

  const otherType = type.id ? null : await prisma.organizationType.findFirst({ where: { isOther: true } });
  const status: RecordStatus = staff ? "approved" : "pending";
  const data = {
    nameTh: str(fd, "nameTh", 300),
    abbrTh: str(fd, "abbrTh", 100),
    nameEn: nameEn!,
    abbrEn: str(fd, "abbrEn", 100),
    organizationTypeId: type.id ?? otherType!.id,
    address,
    phone: str(fd, "phone", 100),
    email,
    website,
    latitude: latitude != null ? new Prisma.Decimal(latitude.toFixed(6)) : null,
    longitude: longitude != null ? new Prisma.Decimal(longitude.toFixed(6)) : null,
    roleDetail: str(fd, "roleDetail", 50000),
    wantGovHelp: str(fd, "wantGovHelp", 50000),
    wantToSupportGov: str(fd, "wantToSupportGov", 50000),
    otherAnswers: buildOther({
      organization_type: type.id ? null : type.other,
      invite_mechanism: invite.other,
      work_area: area.other,
      target_group: target.other,
      disease_group: disease.other,
      scope: scope.other,
      topic: topic.other,
    }),
    formVersion: 3,
    submittedAt: new Date(),
    status,
    reviewNote: null,
    reviewedById: staff ? user.id : null,
    reviewedAt: staff ? new Date() : null,
  };
  const persons = [
    { role: "primary" as const, ...primary },
    ...(Object.values(secondary).some(Boolean) ? [{ role: "secondary" as const, ...secondary }] : []),
  ];
  const relations = {
    persons: { create: persons },
    inviteMechanisms: { create: invite.ids.map((inviteMechanismId) => ({ inviteMechanismId })) },
    workAreas: { create: area.ids.map((workAreaId) => ({ workAreaId })) },
    targetGroups: { create: target.ids.map((targetGroupId) => ({ targetGroupId })) },
    diseaseGroups: { create: disease.ids.map((diseaseGroupId) => ({ diseaseGroupId })) },
    scopes: { create: scope.ids.map((scopeId) => ({ scopeId })) },
    topics: { create: topic.ids.map((topicCollaborationId) => ({ topicCollaborationId })) },
  };

  let contactId: number;
  try {
    if (existing) {
      const cid = existing.id;
      await prisma.$transaction([
        prisma.contactPerson.deleteMany({ where: { contactId: cid } }),
        prisma.contactInviteMechanism.deleteMany({ where: { contactId: cid } }),
        prisma.contactWorkArea.deleteMany({ where: { contactId: cid } }),
        prisma.contactTargetGroup.deleteMany({ where: { contactId: cid } }),
        prisma.contactDiseaseGroup.deleteMany({ where: { contactId: cid } }),
        prisma.contactScope.deleteMany({ where: { contactId: cid } }),
        prisma.contactTopic.deleteMany({ where: { contactId: cid } }),
        prisma.contact.update({ where: { id: cid }, data: { ...data, ...relations } }),
      ]);
      contactId = cid;
      await audit(user.id, "update", "contact", contactId);
    } else {
      const c = await prisma.contact.create({ data: { ...data, ...relations, createdById: user.id } });
      contactId = c.id;
      await audit(user.id, "create", "contact", contactId);
    }
  } catch (err) {
    console.error(err);
    return { error: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
  }

  revalidatePath("/", "layout");
  redirect(staff ? `/network/${contactId}?saved=1` : "/me?sent=1");
}
