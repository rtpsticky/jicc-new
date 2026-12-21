// รายการตัวเลือกตั้งต้น ตาม JICC-new-system.md ข้อ 6
// `labels` = ข้อความตัวเลือกตามที่ปรากฏใน Google Forms (ใช้จับคู่ตอนนำเข้า xlsx)

export type Opt = { en: string; th: string; labels?: string[] };

export const MEETING_FORMAT: Opt[] = [
  { en: "In-person", th: "ประชุม ณ สถานที่" },
  { en: "Online", th: "ออนไลน์" },
  { en: "Hybrid", th: "ผสม" },
  { en: "Unknown", th: "ไม่ทราบ", labels: ["Unknown (ไม่ทราบ)"] },
];

export const MEETING_DURATION: Opt[] = [
  { en: "< 1 day", th: "น้อยกว่า 1 วัน" },
  { en: "1 day", th: "1 วัน" },
  { en: "2 days", th: "2 วัน" },
  { en: "3 days", th: "3 วัน" },
  { en: "4 days", th: "4 วัน" },
  { en: "5 days", th: "5 วัน" },
  { en: "> 5 days", th: "มากกว่า 5 วัน" },
];

export const ORGANIZATION_TYPE: (Opt & { color: string; isOther?: boolean })[] = [
  { en: "Government Agency", th: "องค์กรภาครัฐ", color: "#0E8A59" },
  { en: "Academic Institution", th: "องค์กรด้านการศึกษาวิจัย", color: "#7C3AED" },
  { en: "Civil Society Organization: CSO", th: "องค์กรภาคประชาสังคม", color: "#0891B2" },
  { en: "International Partner/Donor", th: "องค์กรระหว่างประเทศ", color: "#2563EB" },
  { en: "Other", th: "อื่น ๆ", color: "#D97706", isOther: true },
];

export const WORK_AREA: (Opt & { country: "Thailand" | "Myanmar" })[] = [
  ["Tak Province", "จังหวัดตาก", "Thailand"],
  ["Mae Hong Son Province", "จังหวัดแม่ฮ่องสอน", "Thailand"],
  ["Chiang Mai Province", "จังหวัดเชียงใหม่", "Thailand"],
  ["Chiang Rai Province", "จังหวัดเชียงราย", "Thailand"],
  ["Kanchanaburi Province", "จังหวัดกาญจนบุรี", "Thailand"],
  ["Ratchaburi Province", "จังหวัดราชบุรี", "Thailand"],
  ["Phetchaburi Province", "จังหวัดเพชรบุรี", "Thailand"],
  ["Prachuap Khiri Khan Province", "จังหวัดประจวบคีรีขันธ์", "Thailand"],
  ["Chumphon Province", "จังหวัดชุมพร", "Thailand"],
  ["Ranong Province", "จังหวัดระนอง", "Thailand"],
  ["Shan State", "รัฐฉาน", "Myanmar"],
  ["Kayah State", "รัฐกะยา", "Myanmar"],
  ["Kayin State", "รัฐกะเหรี่ยง", "Myanmar"],
  ["Mon State", "รัฐมอญ", "Myanmar"],
  ["Tanintharyi Region", "ภาคตะนาวศรี", "Myanmar"],
].map(([en, th, country]) => ({
  en,
  th,
  country: country as "Thailand" | "Myanmar",
  labels: [
    country === "Thailand"
      ? `${en} - Thailand (${th} ประเทศไทย)`
      : `${en} - Myanmar (${th} สาธารณรัฐแห่งสหภาพเมียนมา)`,
  ],
}));

export const TARGET_GROUP: Opt[] = [
  { en: "Local population", th: "ประชากรทั่วไปในพื้นที่" },
  { en: "Migrant workers", th: "แรงงานต่างชาติ" },
  { en: "Foreign students", th: "นักเรียนต่างชาติ" },
  { en: "Mothers & children", th: "แม่และเด็ก" },
  { en: "Refugee camps", th: "ศูนย์พักพิงชั่วคราว" },
  { en: "Points of Entry", th: "ช่องทางเข้าออกระหว่างประเทศ" },
  { en: "Travelers", th: "นักท่องเที่ยว" },
  { en: "Not specific", th: "ไม่เจาะจง" },
];

export const DISEASE_GROUP: Opt[] = [
  { en: "Non-specific", th: "ไม่เฉพาะเจาะจง", labels: ["Not specific (ไม่เจาะจง)"] },
  { en: "Malaria", th: "มาลาเรีย" },
  { en: "Tuberculosis", th: "วัณโรค" },
  { en: "Vaccine-preventable diseases", th: "โรคติดต่อที่ป้องกันได้ด้วยวัคซีน" },
  { en: "HIV infection / sexually-transmitted infection", th: "โรคติดเชื้อ HIV / โรคติดต่อทางเพศสัมพันธ์" },
  { en: "Food- / Water-borne diseases", th: "โรคติดต่อทางเดินอาหารและน้ำ" },
  { en: "Emerging / Re-emerging diseases", th: "โรคอุบัติใหม่ / อุบัติซ้ำ" },
  { en: "Zoonosis / One-health", th: "โรคติดต่อจากสัตว์สู่คน / โรคติดต่อที่ใช้แนวคิดสุขภาพหนึ่งเดียว" },
  { en: "Antimicrobial resistance", th: "เชื้อจุลชีพดื้อยา" },
  { en: "Non-communicable diseases", th: "โรคไม่ติดต่อ" },
  { en: "Environmental hazard", th: "ภัยจากสิ่งแวดล้อม" },
  { en: "Environmental-related diseases", th: "โรคที่เกี่ยวข้องกับสิ่งแวดล้อม" },
  { en: "Diseases related to maternal and child health", th: "โรคที่เกี่ยวข้องกับแม่และเด็ก" },
  { en: "Wars / Unrest situation", th: "ภัยสงคราม / ความไม่สงบ" },
];

export const SCOPE: Opt[] = [
  { en: "Surveillance", th: "การเฝ้าระวังโรคและภัยสุขภาพ" },
  { en: "Laboratory", th: "การตรวจตัวอย่างทางห้องปฏิบัติการ" },
  { en: "Operation: field work / implement control measures", th: "การปฏิบัติการ - ควบคุมโรคในชุมชน" },
  { en: "Treatment", th: "การรักษา" },
  { en: "Logistics", th: "การจัดสรรวัสดุอุปกรณ์ ทั้งที่เป็นยาและมิใช่ยา" },
  { en: "Risk communication & community engagement", th: "การสื่อสารความเสี่ยงและพัฒนาการมีส่วนร่วมของชุมชน" },
  { en: "Emergency management & response", th: "การจัดการและตอบโต้ภาวะฉุกเฉิน" },
  { en: "Planning", th: "การสร้างและพัฒนาแผน" },
  { en: "Financing", th: "การหา/จัดสรรงบประมาณ" },
  { en: "Research & innovation", th: "การพัฒนางานวิจัยและนวัตกรรม" },
  { en: "Training", th: "การฝึกอบรม" },
  { en: "Humanitarian", th: "การช่วยเหลือด้านมนุษยธรรม" },
  { en: "Development and Education", th: "ด้านการพัฒนาและการศึกษา" },
  { en: "Global health security", th: "ความมั่นคงด้านสุขภาพโลก" },
  { en: "Legal and Policy", th: "ด้านกฎหมายเพื่อเข้าถึงบริการพื้นฐานและส่งเสริมสิทธิ" },
  { en: "Not specific", th: "ไม่เจาะจง" },
];

export const TOPIC_COLLABORATION: Opt[] = [
  { en: "Co-planning", th: "การจัดทำแผนดำเนินงานร่วมกัน" },
  { en: "Data/information sharing", th: "การแชร์ข้อมูลระหว่างหน่วยงาน" },
  { en: "Sharing resources", th: "การแชร์วัสดุอุปกรณ์ร่วมกัน" },
  { en: "Training", th: "การฝึกทักษะร่วมกัน" },
  { en: "Simulation exercise", th: "การจำลองสถานการณ์ร่วมกัน" },
  { en: "Co-research & innovation", th: "การพัฒนางานวิจัยและนวัตกรรมร่วมกัน" },
];

export const INVITE_MECHANISM: Opt[] = [
  { en: "Official government letters", th: "เอกสาราชการ" },
  { en: "Official email invitation", th: "เชิญผ่านทาง Email" },
];

// 6.10 รายชื่อหน่วยงาน (ผู้จัด / ผู้เข้าร่วมประชุม) — type = name_en ของ ORGANIZATION_TYPE
export const ORGANIZATION: (Opt & { type: string })[] = [
  { en: "Tak Provincial Public Health Office", th: "สสจ.ตาก", type: "Government Agency" },
  { en: "Office of Disease Prevention and Control 2, Phitsanulok", th: "สคร.2", type: "Government Agency" },
  { en: "Regional Health Office 2", th: "เขตสุขภาพที่ 2", type: "Government Agency" },
  { en: "Health Center 2", th: "ศูนย์อนามัยที่ 2", type: "Government Agency" },
  { en: "Mae Sot Hospital", th: "โรงพยาบาลแม่สอด", type: "Government Agency" },
  { en: "Mae Sot District Public Health Office", th: "สสอ.แม่สอด", type: "Government Agency" },
  { en: "Mae Ramat Hospital", th: "โรงพยาบาลแม่ระมาด", type: "Government Agency" },
  { en: "Mae Ramat District Public Health Office", th: "สสอ.แม่ระมาด", type: "Government Agency" },
  { en: "Phop Phra Hospital", th: "โรงพยาบาลพบพระ", type: "Government Agency" },
  { en: "Phop Phra District Public Health Office", th: "สสอ.พบพระ", type: "Government Agency" },
  { en: "Tha Song Yang Hospital", th: "โรงพยาบาลท่าสองยาง", type: "Government Agency" },
  { en: "Tha Song Yang District Public Health Office", th: "สสอ.ท่าสองยาง", type: "Government Agency" },
  { en: "Umphang Hospital", th: "โรงพยาบาลอุ้มผาง", type: "Government Agency" },
  { en: "Umphang District Public Health Office", th: "สสอ.อุ้มผาง", type: "Government Agency" },
  { en: "King Chulalongkorn Memorial Hospital", th: "โรงพยาบาลจุฬาลงกรณ์", type: "Academic Institution" },
  {
    en: "Faculty of Tropical Medicine, Mahidol University",
    th: "คณะเวชศาสตร์เขตร้อน มหาวิทยาลัยมหิดล",
    type: "Academic Institution",
  },
  {
    en: "Shoklo Malaria Research Unit - SMRU",
    th: "หน่วยวิจัยมาลาเรียโซโกล",
    type: "Academic Institution",
  },
  { en: "Mae Tao Clinic - MTC", th: "แม่ตาวคลินิก", type: "Civil Society Organization: CSO" },
  {
    en: "Help without Frontiers Thailand Foundation - HWF",
    th: "มูลนิธิช่วยไร้พรมแดน",
    type: "Civil Society Organization: CSO",
  },
  {
    en: "Humanity & Inclusion - HI",
    th: "องค์การฮิวแมนนิตี แอนด์ อินคลูชั่น",
    type: "International Partner/Donor",
  },
  {
    en: "World Vision Foundation",
    th: "มูลนิธิศุภนิมิตแห่งประเทศไทย",
    type: "Civil Society Organization: CSO",
    labels: ["World Vision Foundation (มูธนิธิศุภนิมิตแห่งประเทศไทย)"],
  },
  { en: "Raks Thai Foundation", th: "มูลนิธิรักษ์ไทย", type: "Civil Society Organization: CSO" },
  { en: "Give Hope Group - GHG", th: "กลุ่มมอบความหวัง", type: "Civil Society Organization: CSO" },
  { en: "Hsa Thoo Lei Foundation - HTL", th: "", type: "Civil Society Organization: CSO", labels: ["Hsa Thoo Lei Foundation - HTL"] },
  { en: "Dreamlopments Foundation - DLP", th: "", type: "Civil Society Organization: CSO", labels: ["Dreamlopments Foundation - DLP"] },
  { en: "ALIGHT", th: "", type: "International Partner/Donor", labels: ["ALIGHT"] },
  { en: "10 Burmese CSOs", th: "10 เครือข่ายภาคประชาสังคม", type: "Civil Society Organization: CSO" },
  {
    en: "International Rescue Committee - IRC",
    th: "",
    type: "International Partner/Donor",
    labels: ["International Rescue Committee - IRC"],
  },
  {
    en: "International Organization for Migration - IOM-UN Migration",
    th: "องค์การระหว่างประเทศเพื่อการโยกย้ายถิ่นฐาน",
    type: "International Partner/Donor",
    labels: [
      "Internatinal Organization for Migration - IOM-UN Migration (องค์การระหว่างประเทศเพื่อการโยกย้ายถิ่นฐาน)",
    ],
  },
  {
    en: "World Health Organization, Country Office for Thailand - WHO Thailand",
    th: "องค์การอนามัยโลกประจำประเทศไทย",
    type: "International Partner/Donor",
  },
  {
    en: "United Nation Children's Fund - UNICEF",
    th: "กองทุนเพื่อเด็กแห่งสหประชาชาติ",
    type: "International Partner/Donor",
  },
  {
    en: "Thailand MOPH - U.S. CDC Collaboration - TUC",
    th: "ศูนย์ความร่วมมือ ไทย-สหรัฐ ด้านสาธารณสุข",
    type: "International Partner/Donor",
  },
  {
    en: "USAID/RDMA",
    th: "U.S. Agency for International Development/Regional Development Mission for Asia",
    type: "International Partner/Donor",
    labels: ["U.S. Agency for International Development/Regional Development Mission for Asia (USAID/RDMA)"],
  },
];

/** ข้อความตัวเลือกตามรูปแบบในฟอร์มเดิม "English (ไทย)" */
export function formLabels(o: Opt): string[] {
  const out = new Set<string>(o.labels ?? []);
  if (o.th) out.add(`${o.en} (${o.th})`);
  out.add(o.en);
  return [...out];
}
