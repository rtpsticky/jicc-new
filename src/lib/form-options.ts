import type { Lang } from "./utils";
import type { Opt } from "@/components/form/fields";

type L = { id: number; nameEn: string; nameTh: string | null; isActive: boolean; country?: string; organizationTypeId?: number | null };

/** ตัวเลือกในฟอร์ม: เฉพาะที่เปิดใช้งาน + ที่ถูกเลือกไว้แล้ว (ข้อมูลเก่ายังแสดงได้) */
export function toOpts(list: L[], lang: Lang, keep: (number | null | undefined)[] = [], group?: (x: L) => string | undefined): Opt[] {
  const k = new Set(keep.filter(Boolean));
  return list
    .filter((x) => x.isActive || k.has(x.id))
    .map((x) => {
      const main = lang === "th" ? x.nameTh || x.nameEn : x.nameEn;
      const sub = lang === "th" ? (x.nameTh ? x.nameEn : undefined) : x.nameTh || undefined;
      return { id: x.id, label: main, sub: sub && sub !== main ? sub : undefined, group: group?.(x) };
    });
}
