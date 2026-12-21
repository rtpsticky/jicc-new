import type { Prisma, RecordStatus } from "@prisma/client";
import { ids } from "./utils";

export type SP = Record<string, string | string[] | undefined>;

export type Filters = {
  q: string;
  country: string[]; // Thailand | Myanmar
  workArea: number[];
  targetGroup: number[];
  diseaseGroup: number[];
  scope: number[];
  // การประชุม
  from: string;
  to: string;
  format: number[];
  organizer: number[];
  organizerType: number[];
  // หน่วยงาน
  orgType: number[];
  topic: number[];
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export function parseFilters(sp: SP): Filters {
  const from = one(sp.from);
  const to = one(sp.to);
  return {
    q: one(sp.q).trim().slice(0, 200),
    country: one(sp.country)
      .split(",")
      .filter((c) => c === "Thailand" || c === "Myanmar"),
    workArea: ids(sp.work_area),
    targetGroup: ids(sp.target_group),
    diseaseGroup: ids(sp.disease_group),
    scope: ids(sp.scope),
    from: isDate(from) ? from : "",
    to: isDate(to) ? to : "",
    format: ids(sp.format),
    organizer: ids(sp.organizer),
    organizerType: ids(sp.organizer_type),
    orgType: ids(sp.org_type),
    topic: ids(sp.topic),
  };
}

export const hasAnyFilter = (f: Filters) =>
  !!(f.q || f.from || f.to) ||
  [f.country, f.workArea, f.targetGroup, f.diseaseGroup, f.scope, f.format, f.organizer, f.organizerType, f.orgType, f.topic].some(
    (a) => a.length > 0,
  );

/** ภายในตัวกรองเดียวกัน = OR · ข้ามตัวกรอง = AND (ข้อ 9) */
export function meetingWhere(f: Filters, status: RecordStatus | "any" = "approved"): Prisma.MeetingWhereInput {
  const and: Prisma.MeetingWhereInput[] = [{ deletedAt: null }];
  if (status !== "any") and.push({ status });
  if (f.q) {
    const c = { contains: f.q, mode: "insensitive" as const };
    and.push({
      OR: [
        { meetingName: c },
        { objective: c },
        { conclusion: c },
        { organizerOther: c },
        { organizer: { OR: [{ nameEn: c }, { nameTh: c }] } },
      ],
    });
  }
  if (f.country.length) and.push({ workAreas: { some: { workArea: { country: { in: f.country as ("Thailand" | "Myanmar")[] } } } } });
  if (f.workArea.length) and.push({ workAreas: { some: { workAreaId: { in: f.workArea } } } });
  if (f.targetGroup.length) and.push({ targetGroups: { some: { targetGroupId: { in: f.targetGroup } } } });
  if (f.diseaseGroup.length) and.push({ diseaseGroups: { some: { diseaseGroupId: { in: f.diseaseGroup } } } });
  if (f.scope.length) and.push({ scopes: { some: { scopeId: { in: f.scope } } } });
  if (f.from) and.push({ meetingDate: { gte: new Date(f.from + "T00:00:00Z") } });
  if (f.to) and.push({ meetingDate: { lte: new Date(f.to + "T00:00:00Z") } });
  if (f.format.length) and.push({ meetingFormatId: { in: f.format } });
  if (f.organizer.length) and.push({ organizerId: { in: f.organizer } });
  if (f.organizerType.length) and.push({ organizerTypeId: { in: f.organizerType } });
  return { AND: and };
}

export function contactWhere(f: Filters, status: RecordStatus | "any" = "approved"): Prisma.ContactWhereInput {
  const and: Prisma.ContactWhereInput[] = [{ deletedAt: null }];
  if (status !== "any") and.push({ status });
  if (f.q) {
    const c = { contains: f.q, mode: "insensitive" as const };
    and.push({ OR: [{ nameEn: c }, { nameTh: c }, { abbrEn: c }, { abbrTh: c }, { roleDetail: c }] });
  }
  if (f.country.length) and.push({ workAreas: { some: { workArea: { country: { in: f.country as ("Thailand" | "Myanmar")[] } } } } });
  if (f.workArea.length) and.push({ workAreas: { some: { workAreaId: { in: f.workArea } } } });
  if (f.targetGroup.length) and.push({ targetGroups: { some: { targetGroupId: { in: f.targetGroup } } } });
  if (f.diseaseGroup.length) and.push({ diseaseGroups: { some: { diseaseGroupId: { in: f.diseaseGroup } } } });
  if (f.scope.length) and.push({ scopes: { some: { scopeId: { in: f.scope } } } });
  if (f.orgType.length) and.push({ organizationTypeId: { in: f.orgType } });
  if (f.topic.length) and.push({ topics: { some: { topicCollaborationId: { in: f.topic } } } });
  return { AND: and };
}

/** แปลง Filters กลับเป็น query string (สำหรับลิงก์ส่งออก/แบ่งหน้า) */
export function filtersToQuery(sp: SP, extra: Record<string, string | number | undefined> = {}): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (k === "page") continue;
    const s = Array.isArray(v) ? v.join(",") : v;
    if (s) p.set(k, s);
  }
  for (const [k, v] of Object.entries(extra)) {
    if (v === undefined || v === "") p.delete(k);
    else p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}
