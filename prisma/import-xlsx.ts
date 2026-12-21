// นำเข้าข้อมูลตั้งต้นจากไฟล์ export ของ Google Forms (JICC-new-system.md ข้อ 12)
// ใช้: npm run db:import -- "Form2_JICC_Border Health Meeting.xlsx" "JICC_Contact Information.xlsx" [--force]
//   --force  ลบการประชุมและหน่วยงานที่มีอยู่ก่อนนำเข้าใหม่
import { Prisma } from "@prisma/client";
import { createPrisma } from "./client";
import ExcelJS from "exceljs";
import * as M from "./master-data";
import { seedLookups } from "./seed";

const prisma = createPrisma(2);
const report: string[] = [];
const warn = (msg: string) => report.push(msg);

// ---------------------------------------------------------------- helpers
type Row = Record<string, unknown>;

function cellText(v: unknown): unknown {
  if (v == null) return null;
  if (v instanceof Date) return v;
  if (typeof v === "object") {
    const o = v as { richText?: { text: string }[]; text?: string; result?: unknown; hyperlink?: string };
    if (o.richText) return o.richText.map((r) => r.text).join("");
    if (o.text != null) return o.text;
    if (o.result != null) return o.result;
    if (o.hyperlink) return o.hyperlink;
  }
  return v;
}

async function readSheets(file: string) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  return wb.worksheets.map((ws) => {
    const headers: string[] = [];
    ws.getRow(1).eachCell({ includeEmpty: true }, (c, i) => (headers[i] = String(cellText(c.value) ?? "").trim()));
    const rows: Row[] = [];
    ws.eachRow((r, n) => {
      if (n === 1) return;
      const row: Row = {};
      headers.forEach((h, i) => h && (row[h] = cellText(r.getCell(i).value)));
      if (Object.values(row).some((v) => v != null && v !== "")) rows.push(row);
    });
    return { name: ws.name, headers, rows };
  });
}

/** หา value ตามหัวคอลัมน์ที่ขึ้นต้นด้วย prefix (ฟอร์มต่างรุ่นเขียนหัวคอลัมน์ต่างกันเล็กน้อย) */
function col(row: Row, prefix: string): unknown {
  const key = Object.keys(row).find((k) => k.toLowerCase().startsWith(prefix.toLowerCase()));
  return key ? row[key] : null;
}

const EMPTY = new Set(["", "-", "--", "n/a", "na", "none", "ไม่มี"]);
function clean(v: unknown): string | null {
  if (v == null) return null;
  let s = String(v).replace(/\u00a0/g, " ").trim();
  s = s.replace(/^["“”]+|["“”]+$/g, "").trim();
  s = s.replace(/^[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]+/, "").trim(); // วรรณยุกต์/สระลอยที่พิมพ์เกินหน้าข้อความ
  return EMPTY.has(s.toLowerCase()) ? null : s;
}

/** Google Forms บันทึกเวลาเป็นเวลาท้องถิ่น (Asia/Bangkok) แต่ exceljs อ่านเป็น UTC */
function bangkokTimestamp(v: unknown): Date | null {
  if (!(v instanceof Date)) return null;
  return new Date(v.getTime() - 7 * 3600 * 1000);
}
function dateOnly(v: unknown): Date | null {
  if (v instanceof Date) return new Date(Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()));
  const s = clean(v);
  if (!s) return null;
  const d = new Date(s);
  return isNaN(+d) ? null : new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

type Lookup = { id: number; nameEn: string };
type Matcher = { label: string; id: number }[];

function matcher(list: M.Opt[], rows: Lookup[]): Matcher {
  const out: Matcher = [];
  for (const o of list) {
    const id = rows.find((r) => r.nameEn === o.en)?.id;
    if (!id) continue;
    for (const label of M.formLabels(o)) out.push({ label, id });
  }
  return out.sort((a, b) => b.label.length - a.label.length);
}

/** แยกคำตอบ checkbox "A (ก), B (ข), ข้อความอื่น" → ids + ข้อความ "อื่น ๆ" */
function parseMulti(raw: unknown, m: Matcher, extra?: Record<string, string>): { ids: number[]; other: string | null; flags: Set<string> } {
  const ids = new Set<number>();
  const flags = new Set<string>();
  let s = raw == null ? "" : String(raw);
  if (extra) {
    for (const [label, flag] of Object.entries(extra)) {
      if (s.includes(label)) {
        flags.add(flag);
        s = s.split(label).join("|");
      }
    }
  }
  for (const { label, id } of m) {
    if (label.includes("(") && s.includes(label)) {
      ids.add(id);
      s = s.split(label).join("|");
    }
  }
  const others: string[] = [];
  for (const tok of s.split(/[|,]/)) {
    const t = clean(tok);
    if (!t) continue;
    const hit = m.find((x) => x.label.toLowerCase() === t.toLowerCase());
    if (hit) ids.add(hit.id);
    else others.push(t);
  }
  return { ids: [...ids], other: others.length ? others.join(", ") : null, flags };
}

function parseSingle(raw: unknown, m: Matcher): { id: number | null; other: string | null } {
  const s = clean(raw);
  if (!s) return { id: null, other: null };
  const hit = m.find((x) => x.label.toLowerCase() === s.toLowerCase());
  return hit ? { id: hit.id, other: null } : { id: null, other: s };
}

function parseParticipants(raw: unknown): { n: number | null; rawText: string | null } {
  if (typeof raw === "number") return { n: Math.round(raw), rawText: null };
  const s = clean(raw);
  if (!s) return { n: null, rawText: null };
  if (/^\d+(\.0+)?$/.test(s)) return { n: parseInt(s, 10), rawText: null };
  const m = s.match(/\d+/);
  const isPeople = /คน|ประมาณ|มากกว่า|people|persons?/i.test(s);
  return { n: m && isPeople ? parseInt(m[0], 10) : null, rawText: s };
}

const driveLinks = (raw: unknown) =>
  (clean(raw) ?? "")
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter((s) => /^https?:\/\//.test(s));

// ---------------------------------------------------------------- หน่วยงานซ้ำ
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** ชื่อที่เขียนต่างกันแต่เป็นหน่วยงานเดียวกัน → key หลัก */
const CONTACT_ALIAS: Record<string, string> = {
  handicapinternationalhumanityinclusion: "humanityinclusion",
  worldvisionfoundationofthailand: "worldvisionfoundationthailand",
  nationalhealthfoundationthailand: "nationalhealthfoundation",
  helpwithoutfrontiersfoundationthailand: "helpwithoutfrontiersthailandfoundation",
};
const contactKey = (nameEn: string) => {
  const k = norm(nameEn);
  return CONTACT_ALIAS[k] ?? k;
};

/** ผูกรายชื่อหน่วยงานในฟอร์มประชุม (6.10) กับโปรไฟล์เครือข่าย (13.3) */
const ORG_TO_CONTACT: Record<string, string> = {
  "Office of Disease Prevention and Control 2, Phitsanulok": "officeofdiseasepreventionandcontrolregion2phitsanulok",
  "Shoklo Malaria Research Unit - SMRU": "shoklomalariaresearchunit",
  "Mae Tao Clinic - MTC": "maetaoclinic",
  "Help without Frontiers Thailand Foundation - HWF": "helpwithoutfrontiersthailandfoundation",
  "Humanity & Inclusion - HI": "humanityinclusion",
  "World Vision Foundation": "worldvisionfoundationthailand",
  "Raks Thai Foundation": "raksthaifoundation",
  "Give Hope Group - GHG": "givehopegroup",
  "Hsa Thoo Lei Foundation - HTL": "hsathooleifoundation",
  "Dreamlopments Foundation - DLP": "dreamlopmentsfoundation",
  ALIGHT: "alight",
  "International Rescue Committee - IRC": "internationalrescuecommittee",
  "International Organization for Migration - IOM-UN Migration": "internatinalorganizationformigration",
  "World Health Organization, Country Office for Thailand - WHO Thailand": "whocountryofficeforthailand",
  "United Nation Children's Fund - UNICEF": "unitednationchildrensfund",
  "Thailand MOPH - U.S. CDC Collaboration - TUC": "thailandmophuscdccollaboration",
  "USAID/RDMA": "usagencyforinternationaldevelopmentregionaldevelopmentmissionforasia",
};

// ---------------------------------------------------------------- main
async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const [meetingFile, contactFile] = args.filter((a) => !a.startsWith("--"));
  if (!meetingFile || !contactFile) {
    console.error('ใช้: npm run db:import -- "<meeting.xlsx>" "<contact.xlsx>" [--force]');
    process.exit(1);
  }

  const existing = (await prisma.meeting.count()) + (await prisma.contact.count());
  if (existing && !force) {
    console.error(`มีข้อมูลอยู่แล้ว ${existing} รายการ — ใส่ --force เพื่อลบแล้วนำเข้าใหม่`);
    process.exit(1);
  }
  if (force) {
    await prisma.organization.updateMany({ data: { contactId: null } });
    await prisma.meeting.deleteMany();
    await prisma.contact.deleteMany();
  }

  await seedLookups(prisma);
  const [fmt, dur, otype, org, wa, tg, dg, sc, tc, im] = await Promise.all([
    prisma.meetingFormat.findMany(),
    prisma.meetingDuration.findMany(),
    prisma.organizationType.findMany(),
    prisma.organization.findMany(),
    prisma.workArea.findMany(),
    prisma.targetGroup.findMany(),
    prisma.diseaseGroup.findMany(),
    prisma.scope.findMany(),
    prisma.topicCollaboration.findMany(),
    prisma.inviteMechanism.findMany(),
  ]);
  const mFmt = matcher(M.MEETING_FORMAT, fmt);
  const mDur = matcher(M.MEETING_DURATION, dur);
  const mType = matcher(M.ORGANIZATION_TYPE, otype);
  const mOrg = matcher(M.ORGANIZATION, org);
  const mWa = matcher(M.WORK_AREA, wa);
  const mTg = matcher(M.TARGET_GROUP, tg);
  const mDg = matcher(M.DISEASE_GROUP, dg);
  const mSc = matcher(M.SCOPE, sc);
  const mTc = matcher(M.TOPIC_COLLABORATION, tc);
  const mIm = matcher(M.INVITE_MECHANISM, im);
  const otherTypeId = otype.find((t) => t.isOther)!.id;
  const unknownFormatId = fmt.find((f) => f.nameEn === "Unknown")!.id;

  // ------------------------------------------------ การประชุม
  const [meetingSheet] = await readSheets(meetingFile);
  let nMeeting = 0;
  for (const [i, r] of meetingSheet.rows.entries()) {
    const rowNo = i + 2;
    const name = clean(col(r, "Meeting Name"));
    if (!name) continue;
    const other: Record<string, string> = {};
    const date = dateOnly(col(r, "Meeting Date"));
    const submittedAt = bangkokTimestamp(col(r, "Timestamp"));
    if (!date) {
      warn(`การประชุม แถว ${rowNo}: ไม่มีวันที่ประชุม — ข้าม`);
      continue;
    }
    if (date.getUTCFullYear() < 2019) warn(`การประชุม แถว ${rowNo}: วันที่ประชุมน่าสงสัย ${date.toISOString().slice(0, 10)} — "${name.slice(0, 60)}"`);
    if (submittedAt && date > submittedAt) warn(`การประชุม แถว ${rowNo}: วันที่ประชุมอยู่หลังวันส่งฟอร์ม — "${name.slice(0, 60)}"`);

    const format = parseSingle(col(r, "Meeting Format"), mFmt);
    if (format.other) other.meeting_format = format.other;
    const duration = parseSingle(col(r, "Meeting Duration"), mDur);
    if (!duration.id) warn(`การประชุม แถว ${rowNo}: ไม่พบระยะเวลา "${col(r, "Meeting Duration")}"`);
    const hostType = parseSingle(col(r, "Host Organization Type"), mType);
    if (hostType.other) other.organizer_type = hostType.other;
    const host = parseSingle(col(r, "Host Organization ("), mOrg);
    const parts = parseMulti(col(r, "Participants"), mOrg, { "Not sure (ไม่มั่นใจ)": "not_sure" });
    if (parts.other) other.participants = parts.other;
    const pn = parseParticipants(col(r, "Number of Participant"));
    if (pn.rawText) other.participants_number = pn.rawText;
    if (pn.n == null) warn(`การประชุม แถว ${rowNo}: ไม่มีจำนวนผู้เข้าร่วม${pn.rawText ? ` ("${pn.rawText}")` : ""}`);
    const area = parseMulti(col(r, "Area"), mWa);
    if (area.other) other.work_area = area.other;
    const target = parseMulti(col(r, "Target Group"), mTg);
    if (target.other) other.target_group = target.other;
    const disease = parseMulti(col(r, "Disease Group"), mDg);
    if (disease.other) other.disease_group = disease.other;
    const scope = parseMulti(col(r, "Scope"), mSc);
    if (scope.other) other.scope = scope.other;

    const files = driveLinks(col(r, "Meeting Conclusion_File"));
    const images = driveLinks(col(r, "Meeting Image"));

    await prisma.meeting.create({
      data: {
        meetingName: name,
        meetingDate: date,
        meetingFormatId: format.id ?? unknownFormatId,
        meetingDurationId: duration.id ?? dur[0].id,
        organizerTypeId: hostType.id ?? (hostType.other ? otherTypeId : null),
        organizerId: host.id,
        organizerOther: host.other,
        participantsNumber: pn.n,
        participantsNotSure: parts.flags.has("not_sure"),
        objective: clean(col(r, "Meeting Objective")) ?? "-",
        conclusion: clean(col(r, "Meeting Conclusion (")),
        remark: clean(col(r, "Remark")),
        otherAnswers: other,
        submittedByEmail: clean(col(r, "Email Address")),
        submittedAt,
        status: "approved",
        reviewedAt: new Date(),
        participants: { create: parts.ids.map((organizationId) => ({ organizationId })) },
        workAreas: { create: area.ids.map((workAreaId) => ({ workAreaId })) },
        targetGroups: { create: target.ids.map((targetGroupId) => ({ targetGroupId })) },
        diseaseGroups: { create: disease.ids.map((diseaseGroupId) => ({ diseaseGroupId })) },
        scopes: { create: scope.ids.map((scopeId) => ({ scopeId })) },
        attachments: {
          create: [
            ...files.map((url) => ({ kind: "conclusion_file" as const, url, originalName: "Google Drive" })),
            ...images.map((url) => ({ kind: "image" as const, url, originalName: "Google Drive" })),
          ],
        },
      },
    });
    if (/ไม่เคยจัดประชุม/.test(name)) warn(`การประชุม แถว ${rowNo}: อาจไม่ใช่การประชุมจริง — "${name}"`);
    nMeeting++;
  }

  // ------------------------------------------------ เครือข่ายหน่วยงาน
  const sheets = await readSheets(contactFile);
  type Pending = { row: Row; version: number; ts: Date | null; sheet: string; rowNo: number };
  const byKey = new Map<string, Pending[]>();
  for (const sh of sheets) {
    const version = /2\s*$/.test(sh.name) ? 2 : 1;
    sh.rows.forEach((row, i) => {
      const nameEn = clean(col(row, "Organization Name_Eng"));
      if (!nameEn) return;
      const key = contactKey(nameEn);
      const ts = bangkokTimestamp(col(row, "Timestamp"));
      byKey.set(key, [...(byKey.get(key) ?? []), { row, version, ts, sheet: sh.name, rowNo: i + 2 }]);
    });
  }

  const contactIdByKey = new Map<string, number>();
  for (const [key, list] of byKey) {
    list.sort((a, b) => (a.ts?.getTime() ?? 0) - (b.ts?.getTime() ?? 0));
    const latest = list[list.length - 1];
    if (list.length > 1) {
      const names = list.map((x) => `"${clean(col(x.row, "Organization Name_Eng"))}" (${x.sheet} แถว ${x.rowNo})`);
      warn(`หน่วยงานซ้ำ ${list.length} คำตอบ → ใช้คำตอบล่าสุด: ${names.join(" / ")}`);
    }
    const r = latest.row;
    const other: Record<string, string> = {};
    const type = parseSingle(col(r, "Organization Type"), mType);
    if (type.other) other.organization_type = type.other;
    const invite = parseMulti(col(r, "Mechanism of Invitation"), mIm);
    if (invite.other) other.invite_mechanism = invite.other;
    const area = parseMulti(col(r, "Work Area"), mWa);
    if (area.other) other.work_area = area.other;
    const target = parseMulti(col(r, "Target Group"), mTg);
    if (target.other) other.target_group = target.other;
    const disease = parseMulti(col(r, "Disease Group"), mDg);
    if (disease.other) other.disease_group = disease.other;
    const scope = parseMulti(col(r, "Roles & Responsibilities ("), mSc);
    if (scope.other) other.scope = scope.other;
    const topic = parseMulti(col(r, "Topic for Collaboration"), mTc);
    if (topic.other) other.topic = topic.other;
    for (const [k, v] of Object.entries(other)) {
      if (v.length > 200) warn(`หน่วยงาน "${clean(col(r, "Organization Name_Eng"))}": คำตอบ "อื่น ๆ" ช่อง ${k} ยาว ${v.length} ตัวอักษร — ควรตรวจ`);
    }

    const person = (p: "Primary" | "Secondary") => {
      const data = {
        nameTh: clean(col(r, `${p} Coordinator Full Name_Thai`)),
        nameEn: clean(col(r, `${p} Coordinator Full Name_Eng`)),
        phone: clean(col(r, `${p} Coordinator Phone`)),
        email: clean(col(r, `${p} Coordinator Email`)),
        lineId: clean(col(r, `${p} Coordinator Line`)),
      };
      return Object.values(data).some(Boolean) ? { role: p === "Primary" ? ("primary" as const) : ("secondary" as const), ...data } : null;
    };
    const persons = [person("Primary"), person("Secondary")].filter((x) => x !== null);

    const created = await prisma.contact.create({
      data: {
        nameTh: clean(col(r, "Organization Name_Thai")),
        abbrTh: clean(col(r, "Organization Abbreviation/Acronym_Thai"))?.replace(/^\(|\)$/g, "").trim() || null,
        nameEn: clean(col(r, "Organization Name_Eng"))!,
        abbrEn: clean(col(r, "Organization Abbreviation/Acronym_Eng")),
        organizationTypeId: type.id ?? otherTypeId,
        address: clean(col(r, "Address")),
        phone: clean(col(r, "Organization Phone")),
        email: clean(col(r, "Organization Email")),
        website: clean(col(r, "Organization Website")),
        roleDetail: clean(col(r, "Please provide more information")),
        wantGovHelp: clean(col(r, "Which areas does your organization want the")),
        wantToSupportGov: clean(col(r, "Which areas does your organization want to support")),
        otherAnswers: other,
        formVersion: latest.version,
        submittedAt: latest.ts,
        status: "approved",
        reviewedAt: new Date(),
        persons: { create: persons },
        workAreas: { create: area.ids.map((workAreaId) => ({ workAreaId })) },
        targetGroups: { create: target.ids.map((targetGroupId) => ({ targetGroupId })) },
        diseaseGroups: { create: disease.ids.map((diseaseGroupId) => ({ diseaseGroupId })) },
        scopes: { create: scope.ids.map((scopeId) => ({ scopeId })) },
        topics: { create: topic.ids.map((topicCollaborationId) => ({ topicCollaborationId })) },
        inviteMechanisms: { create: invite.ids.map((inviteMechanismId) => ({ inviteMechanismId })) },
      },
    });
    contactIdByKey.set(key, created.id);
  }

  let linked = 0;
  for (const o of org) {
    const key = ORG_TO_CONTACT[o.nameEn];
    const contactId = key ? contactIdByKey.get(key) : undefined;
    if (contactId) {
      await prisma.organization.update({ where: { id: o.id }, data: { contactId } });
      linked++;
    }
  }

  console.log(`\n✔ นำเข้าการประชุม ${nMeeting} รายการ`);
  console.log(`✔ นำเข้าหน่วยงาน ${contactIdByKey.size} แห่ง (จาก ${[...byKey.values()].flat().length} คำตอบ)`);
  console.log(`✔ ผูกรายชื่อหน่วยงานกับโปรไฟล์เครือข่าย ${linked} รายการ`);
  console.log(`• หน่วยงานที่ยังไม่มีพิกัดบนแผนที่: ${contactIdByKey.size} แห่ง`);
  if (report.length) {
    console.log(`\n— รายการที่ควรตรวจ (${report.length}) —`);
    report.forEach((r) => console.log("  - " + r));
  }
}

main()
  .catch((e) => {
    if (e instanceof Prisma.PrismaClientKnownRequestError) console.error(e.code, e.meta);
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
