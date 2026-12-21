import clsx, { type ClassValue } from "clsx";

export const cn = (...v: ClassValue[]) => clsx(v);

export type Lang = "th" | "en";

/** ชื่อตามภาษา — ตัวเลือกทุกตารางมี nameEn / nameTh */
export function nm(o: { nameEn: string; nameTh?: string | null } | null | undefined, lang: Lang): string {
  if (!o) return "";
  return lang === "th" ? o.nameTh || o.nameEn : o.nameEn;
}

const TH_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** วันที่ล้วน (date) — แสดงตามปฏิทินไทย/สากล */
export function fmtDate(d: Date | string | null | undefined, lang: Lang): string {
  if (!d) return "-";
  const x = typeof d === "string" ? new Date(d) : d;
  const day = x.getUTCDate();
  const m = x.getUTCMonth();
  const y = x.getUTCFullYear();
  return lang === "th" ? `${day} ${TH_MONTHS[m]} ${y + 543}` : `${day} ${EN_MONTHS[m]} ${y}`;
}

/** เวลาบันทึกระบบ — แสดงเป็น Asia/Bangkok */
export function fmtDateTime(d: Date | string | null | undefined, lang: Lang): string {
  if (!d) return "-";
  return new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  }).format(typeof d === "string" ? new Date(d) : d);
}

export const fmtNum = (n: number | null | undefined) => (n == null ? "-" : n.toLocaleString("en-US"));

export function toInt(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) && String(v).trim() !== "" ? Math.trunc(n) : null;
}

export function ids(v: string | string[] | undefined | null): number[] {
  if (!v) return [];
  const arr = Array.isArray(v) ? v : v.split(",");
  return arr.map((s) => parseInt(s, 10)).filter((n) => Number.isFinite(n));
}

export function otherText(other: unknown, key: string): string | null {
  if (other && typeof other === "object" && key in other) {
    const v = (other as Record<string, unknown>)[key];
    return typeof v === "string" && v.trim() ? v : null;
  }
  return null;
}
