import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser, isStaff } from "@/lib/auth";
import { meetingWhere, parseFilters } from "@/lib/filters";
import { bangkok, joinLabels, label, workbookResponse } from "@/lib/export";
import { otherText } from "@/lib/utils";
import { audit } from "@/lib/audit";

const HEADERS = [
  "Timestamp",
  "Email Address",
  "Meeting Name (ชื่อการประชุม)",
  "Meeting Format (รูปแบบการประชุม)",
  "Meeting Date (วันที่ประชุม)",
  "Meeting Duration (ระยะเวลาที่ประชุม)",
  "Host Organization Type (ชนิดผู้จัดประชุม)",
  "Host Organization (ผู้จัดประชุม)",
  "Participants (ผู้เข้าร่วมประชุม)",
  "Number of Participant (จำนวนผู้เข้าร่วมประชุม)",
  "Meeting Objective (วัตถุประสงค์ของการประชุม)",
  "Meeting Conclusion (ข้อสรุปของการประชุม)",
  "Meeting Conclusion_File (ไฟล์สรุปการประชุม)",
  "Meeting Image (รูปการประชุม)",
  "Area (พื้นที่ที่เกี่ยวข้อง)",
  "Target Group (กลุ่มเป้าหมาย)",
  "Disease Group (กลุ่มโรค)",
  "Scope (ขอบเขต)",
  "Remark (หมายเหตุ)",
];

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!isStaff(user)) return new Response("Forbidden", { status: 403 });
  const sp = Object.fromEntries(req.nextUrl.searchParams);
  const rows = await prisma.meeting.findMany({
    where: meetingWhere(parseFilters(sp)),
    orderBy: { meetingDate: "desc" },
    include: {
      meetingFormat: true,
      meetingDuration: true,
      organizerType: true,
      organizer: true,
      participants: { include: { organization: true } },
      workAreas: { include: { workArea: true } },
      targetGroups: { include: { targetGroup: true } },
      diseaseGroups: { include: { diseaseGroup: true } },
      scopes: { include: { scope: true } },
      attachments: true,
      createdBy: { select: { email: true } },
    },
  });
  const origin = req.nextUrl.origin;
  const fileUrl = (a: { id: number; url: string | null; storageKey: string | null }) => (a.storageKey ? `${origin}/api/files/${a.id}` : (a.url ?? ""));
  const data = rows.map((m) => {
    const o = m.otherAnswers;
    const participants = [
      ...m.participants.map((p) => p.organization),
    ];
    return [
      bangkok(m.submittedAt ?? m.createdAt),
      m.submittedByEmail ?? m.createdBy?.email ?? "",
      m.meetingName,
      label(m.meetingFormat),
      m.meetingDate,
      label(m.meetingDuration),
      m.organizerType ? label(m.organizerType) : (otherText(o, "organizer_type") ?? ""),
      m.organizer ? label(m.organizer) : (m.organizerOther ?? ""),
      [joinLabels(participants), m.participantsNotSure ? "Not sure (ไม่มั่นใจ)" : "", otherText(o, "participants") ?? ""].filter(Boolean).join(", "),
      m.participantsNumber ?? otherText(o, "participants_number") ?? "",
      m.objective,
      m.conclusion ?? "",
      m.attachments.filter((a) => a.kind === "conclusion_file").map(fileUrl).join(", "),
      m.attachments.filter((a) => a.kind === "image").map(fileUrl).join(", "),
      joinLabels(m.workAreas.map((x) => x.workArea), otherText(o, "work_area")),
      joinLabels(m.targetGroups.map((x) => x.targetGroup), otherText(o, "target_group")),
      joinLabels(m.diseaseGroups.map((x) => x.diseaseGroup), otherText(o, "disease_group")),
      joinLabels(m.scopes.map((x) => x.scope), otherText(o, "scope")),
      m.remark ?? "",
    ];
  });
  await audit(user!.id, "export", "meeting", null, { count: rows.length });
  const stamp = new Date().toISOString().slice(0, 10);
  return workbookResponse("Form Responses 1", HEADERS, data, `JICC_meetings_${stamp}.xlsx`);
}
