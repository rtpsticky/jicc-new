import "server-only";
import { cache } from "react";
import { prisma } from "./prisma";

const order = [{ sortOrder: "asc" as const }, { id: "asc" as const }];

/** ตัวเลือกทุกตาราง (รวมที่ปิดใช้งาน — ฟอร์มกรองเฉพาะ isActive เอง) */
export const getLookups = cache(async () => {
  const [meetingFormat, meetingDuration, organizationType, organization, workArea, targetGroup, diseaseGroup, scope, topicCollaboration, inviteMechanism] =
    await Promise.all([
      prisma.meetingFormat.findMany({ orderBy: order }),
      prisma.meetingDuration.findMany({ orderBy: order }),
      prisma.organizationType.findMany({ orderBy: order }),
      prisma.organization.findMany({ orderBy: order }),
      prisma.workArea.findMany({ orderBy: order }),
      prisma.targetGroup.findMany({ orderBy: order }),
      prisma.diseaseGroup.findMany({ orderBy: order }),
      prisma.scope.findMany({ orderBy: order }),
      prisma.topicCollaboration.findMany({ orderBy: order }),
      prisma.inviteMechanism.findMany({ orderBy: order }),
    ]);
  return {
    meetingFormat,
    meetingDuration,
    organizationType,
    organization,
    workArea,
    targetGroup,
    diseaseGroup,
    scope,
    topicCollaboration,
    inviteMechanism,
  };
});

export type Lookups = Awaited<ReturnType<typeof getLookups>>;
export type LookupItem = { id: number; nameEn: string; nameTh: string | null; isActive: boolean; country?: string };

/** ตารางตัวเลือกที่ admin จัดการได้ (หน้า 8.7) */
export const LOOKUP_TABLES = {
  meetingFormat: { th: "รูปแบบการประชุม", en: "Meeting format", otherKey: "meeting_format" },
  meetingDuration: { th: "ระยะเวลาที่ประชุม", en: "Meeting duration", otherKey: null },
  organizationType: { th: "ชนิดหน่วยงาน", en: "Organization type", otherKey: "organization_type" },
  organization: { th: "รายชื่อหน่วยงาน (ผู้จัด/ผู้เข้าร่วม)", en: "Organizations (host/participants)", otherKey: "participants" },
  workArea: { th: "พื้นที่", en: "Work area", otherKey: "work_area" },
  targetGroup: { th: "กลุ่มเป้าหมาย", en: "Target group", otherKey: "target_group" },
  diseaseGroup: { th: "กลุ่มโรค", en: "Disease group", otherKey: "disease_group" },
  scope: { th: "ขอบเขตงาน / หน้าที่", en: "Scope / Roles", otherKey: "scope" },
  topicCollaboration: { th: "ประเด็นความร่วมมือ", en: "Topic for collaboration", otherKey: "topic" },
  inviteMechanism: { th: "กระบวนการเชิญประชุม", en: "Invitation mechanism", otherKey: "invite_mechanism" },
} as const;

export type LookupTable = keyof typeof LOOKUP_TABLES;
export const isLookupTable = (s: string): s is LookupTable => s in LOOKUP_TABLES;
