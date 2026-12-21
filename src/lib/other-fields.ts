/** ช่องที่มีคำตอบ "อื่น ๆ" → ตารางตัวเลือกที่เกี่ยวข้อง */
export const OTHER_FIELDS = {
  meeting: {
    organizer_type: "organizationType",
    participants: "organization",
    work_area: "workArea",
    target_group: "targetGroup",
    disease_group: "diseaseGroup",
    scope: "scope",
  },
  contact: {
    organization_type: "organizationType",
    invite_mechanism: "inviteMechanism",
    work_area: "workArea",
    target_group: "targetGroup",
    disease_group: "diseaseGroup",
    scope: "scope",
    topic: "topicCollaboration",
  },
} as const;

export const FIELD_LABEL: Record<string, { th: string; en: string }> = {
  organizer_type: { th: "ชนิดผู้จัดประชุม", en: "Host organization type" },
  participants: { th: "ผู้เข้าร่วมประชุม", en: "Participants" },
  organization_type: { th: "ชนิดของหน่วยงาน", en: "Organization type" },
  invite_mechanism: { th: "กระบวนการเชิญประชุม", en: "Invitation mechanism" },
  work_area: { th: "พื้นที่", en: "Area" },
  target_group: { th: "กลุ่มเป้าหมาย", en: "Target group" },
  disease_group: { th: "กลุ่มโรค", en: "Disease group" },
  scope: { th: "ขอบเขต / หน้าที่", en: "Scope / Roles" },
  topic: { th: "ประเด็นความร่วมมือ", en: "Topic for collaboration" },
  meeting_format: { th: "รูปแบบการประชุม", en: "Meeting format" },
  participants_number: { th: "จำนวนผู้เข้าร่วม (ข้อความเดิม)", en: "Participants (original text)" },
};

/** แยกคำตอบ "อื่น ๆ" ที่คั่นด้วย ", " โดยไม่ตัดจุลภาคที่อยู่ในวงเล็บ */
export function splitOther(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0 && /\s/.test(s[i + 1] ?? "")) {
      out.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}
