import "server-only";
import type { Prisma } from "@prisma/client";
import { withBase } from "@/lib/base-path";

export const meetingListInclude = {
  meetingFormat: true,
  meetingDuration: true,
  organizer: true,
  organizerType: true,
  workAreas: { include: { workArea: true } },
  targetGroups: { include: { targetGroup: true } },
  diseaseGroups: { include: { diseaseGroup: true } },
  scopes: { include: { scope: true } },
} satisfies Prisma.MeetingInclude;

export const meetingDetailInclude = {
  meetingFormat: true,
  meetingDuration: true,
  organizer: { include: { contact: { select: { id: true, status: true, deletedAt: true } } } },
  organizerType: true,
  participants: { include: { organization: { include: { contact: { select: { id: true, status: true, deletedAt: true } } } } } },
  workAreas: { include: { workArea: true } },
  targetGroups: { include: { targetGroup: true } },
  diseaseGroups: { include: { diseaseGroup: true } },
  scopes: { include: { scope: true } },
  attachments: { orderBy: { id: "asc" } },
  createdBy: { select: { id: true, displayName: true, organization: true } },
  reviewedBy: { select: { displayName: true } },
} satisfies Prisma.MeetingInclude;

export const contactListInclude = {
  organizationType: true,
  workAreas: { include: { workArea: true } },
  targetGroups: { include: { targetGroup: true } },
  scopes: { include: { scope: true } },
} satisfies Prisma.ContactInclude;

export const contactDetailInclude = {
  organizationType: true,
  persons: { orderBy: { role: "asc" } },
  workAreas: { include: { workArea: true } },
  targetGroups: { include: { targetGroup: true } },
  diseaseGroups: { include: { diseaseGroup: true } },
  scopes: { include: { scope: true } },
  topics: { include: { topic: true } },
  inviteMechanisms: { include: { inviteMechanism: true } },
  organizations: { select: { id: true } },
  createdBy: { select: { id: true, displayName: true, organization: true } },
  reviewedBy: { select: { displayName: true } },
} satisfies Prisma.ContactInclude;

export type MeetingDetail = Prisma.MeetingGetPayload<{ include: typeof meetingDetailInclude }>;
export type ContactDetail = Prisma.ContactGetPayload<{ include: typeof contactDetailInclude }>;

/** Google Drive open?id= → ลิงก์รูปตัวอย่าง */
export function driveThumb(url: string): string | null {
  const m = url.match(/[?&]id=([\w-]+)/) ?? url.match(/\/d\/([\w-]+)/);
  return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w800` : null;
}

export function attachmentHref(a: { id: number; url: string | null; storageKey: string | null }) {
  return a.storageKey ? withBase(`/api/files/${a.id}`) : (a.url ?? "#");
}
