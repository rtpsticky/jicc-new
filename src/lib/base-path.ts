/** path ที่แอปถูก deploy อยู่ (ตั้งใน next.config.ts ผ่าน BASE_PATH) เช่น "/jicc-meeting" */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * เติม basePath ให้ URL ภายในที่ไม่ได้ผ่าน next/link, redirect หรือ router
 * (เช่น <a> ดาวน์โหลดไฟล์, <Image src>, ลิงก์ใน popup แผนที่)
 */
export function withBase(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  if (BASE_PATH && (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`))) return path;
  return `${BASE_PATH}${path}`;
}

/** path ของ cookie: จำกัดไว้ใต้ basePath เพื่อไม่ชนกับระบบอื่นบนโดเมนเดียวกัน */
export const COOKIE_PATH = BASE_PATH || "/";
