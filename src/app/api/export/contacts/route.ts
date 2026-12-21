import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser, isStaff } from "@/lib/auth";
import { contactWhere, parseFilters } from "@/lib/filters";
import { bangkok, joinLabels, label, workbookResponse } from "@/lib/export";
import { otherText } from "@/lib/utils";
import { audit } from "@/lib/audit";

const P = (role: string, th: string) => [
  `${role} Coordinator Full Name_Thai (ชื่อ นามสกุลภาษาไทยของผู้ประสานงาน${th})`,
  `${role} Coordinator Full Name_Eng (ชื่อ นามสกุลภาษาอังกฤษของผู้ประสานงาน${th})`,
  `${role} Coordinator Phone Number (เบอร์โทรศัพท์ของผู้ประสานงาน${th})`,
  `${role} Coordinator Email (Email ของผู้ประสานงาน${th})`,
  `${role} Coordinator Line ID (Line ID ของผู้ประสานงาน${th})`,
];

const HEADERS = [
  "Timestamp",
  "Organization Name_Thai (ชื่อหน่วยงานเป็นภาษาไทย)",
  "Organization Abbreviation/Acronym_Thai (ชื่อย่อหน่วยงานเป็นภาษาไทย)",
  "Organization Name_Eng (ชื่อหน่วยงานเป็นภาษาอังกฤษ)",
  "Organization Abbreviation/Acronym_Eng (ชื่อย่อหน่วยงานเป็นภาษาอังกฤษ)",
  "Organization Type (ชนิดของหน่วยงาน)",
  "Address (ที่อยู่)",
  "Organization Phone Number (เบอร์โทรศัพท์ของหน่วยงาน)",
  "Organization Email (Email ของหน่วยงาน)",
  "Organization Website (Website ของหน่วยงาน)",
  "Mechanism of Invitation for Meeting (กระบวนการการเชิญประชุม)",
  ...P("Primary", "หลัก"),
  ...P("Secondary", "รอง"),
  "Work Area (พื้นที่ในการทำงาน)",
  "Target Group (กลุ่มเป้าหมาย)",
  "Disease Group (กลุ่มโรค)",
  "Roles & Responsibilities (หน้าที่และความรับผิดชอบ)",
  "Please provide more information about your organization roles & responsibilities (โปรดระบุข้อมูลเพิ่มเติมว่าหน่วยงานของท่านทำงานอะไร)",
  "Topic for Collaboration (ประเด็นสำหรับการทำงานร่วมกัน)",
  "Which areas does your organization want the  government agencies to support? (อยากให้หน่วยงานภาครัฐช่วยในประเด็นใดบ้าง)",
  "Which areas does your organization want to support government agencies? (อยากช่วยเหลือหน่วยงานภาครัฐในประเด็นใดบ้าง)",
  "Latitude",
  "Longitude",
];

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!isStaff(user)) return new Response("Forbidden", { status: 403 });
  const sp = Object.fromEntries(req.nextUrl.searchParams);
  const rows = await prisma.contact.findMany({
    where: contactWhere(parseFilters(sp)),
    orderBy: { nameEn: "asc" },
    include: {
      organizationType: true,
      persons: true,
      inviteMechanisms: { include: { inviteMechanism: true } },
      workAreas: { include: { workArea: true } },
      targetGroups: { include: { targetGroup: true } },
      diseaseGroups: { include: { diseaseGroup: true } },
      scopes: { include: { scope: true } },
      topics: { include: { topic: true } },
    },
  });
  const person = (p?: { nameTh: string | null; nameEn: string | null; phone: string | null; email: string | null; lineId: string | null }) =>
    [p?.nameTh ?? "", p?.nameEn ?? "", p?.phone ?? "", p?.email ?? "", p?.lineId ?? ""];
  const data = rows.map((c) => {
    const o = c.otherAnswers;
    return [
      bangkok(c.submittedAt ?? c.createdAt),
      c.nameTh ?? "",
      c.abbrTh ?? "",
      c.nameEn,
      c.abbrEn ?? "",
      c.organizationType.isOther ? (otherText(o, "organization_type") ?? label(c.organizationType)) : label(c.organizationType),
      c.address ?? "",
      c.phone ?? "",
      c.email ?? "",
      c.website ?? "",
      joinLabels(c.inviteMechanisms.map((x) => x.inviteMechanism), otherText(o, "invite_mechanism")),
      ...person(c.persons.find((p) => p.role === "primary")),
      ...person(c.persons.find((p) => p.role === "secondary")),
      joinLabels(c.workAreas.map((x) => x.workArea), otherText(o, "work_area")),
      joinLabels(c.targetGroups.map((x) => x.targetGroup), otherText(o, "target_group")),
      joinLabels(c.diseaseGroups.map((x) => x.diseaseGroup), otherText(o, "disease_group")),
      joinLabels(c.scopes.map((x) => x.scope), otherText(o, "scope")),
      c.roleDetail ?? "",
      joinLabels(c.topics.map((x) => x.topic), otherText(o, "topic")),
      c.wantGovHelp ?? "",
      c.wantToSupportGov ?? "",
      c.latitude != null ? Number(c.latitude) : "",
      c.longitude != null ? Number(c.longitude) : "",
    ];
  });
  await audit(user!.id, "export", "contact", null, { count: rows.length });
  const stamp = new Date().toISOString().slice(0, 10);
  return workbookResponse("Form Responses 2", HEADERS, data, `JICC_contacts_${stamp}.xlsx`);
}
