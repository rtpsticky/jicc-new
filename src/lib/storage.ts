import "server-only";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export const UPLOAD_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || "./uploads");

const IMAGE = { maxBytes: 10 * 1024 * 1024, exts: ["jpg", "png", "webp"] };
const DOC = { maxBytes: 20 * 1024 * 1024, exts: ["pdf", "docx", "xlsx", "pptx"] };

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

/** ตรวจชนิดไฟล์จากเนื้อหา (magic bytes) ไม่เชื่อนามสกุล/MIME ที่ส่งมา */
function sniff(buf: Buffer, name: string): string | null {
  const b = buf;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "webp";
  if (b.subarray(0, 5).toString() === "%PDF-") return "pdf";
  if (b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) {
    // Office Open XML เป็น zip — แยกชนิดจากโฟลเดอร์ภายใน
    const head = b.subarray(0, Math.min(b.length, 64 * 1024)).toString("latin1");
    if (head.includes("word/")) return "docx";
    if (head.includes("xl/")) return "xlsx";
    if (head.includes("ppt/")) return "pptx";
    const ext = name.split(".").pop()?.toLowerCase();
    if (ext === "docx" || ext === "xlsx" || ext === "pptx") return ext;
  }
  return null;
}

export type Saved = { storageKey: string; mimeType: string; sizeBytes: number; originalName: string };

export async function saveUpload(file: File, kind: "image" | "conclusion_file"): Promise<Saved> {
  const rule = kind === "image" ? IMAGE : DOC;
  if (file.size > rule.maxBytes) throw new Error(`ไฟล์ "${file.name}" ใหญ่เกิน ${rule.maxBytes / 1024 / 1024} MB`);
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf, file.name);
  if (!ext || !rule.exts.includes(ext)) {
    throw new Error(`ไฟล์ "${file.name}" ไม่ใช่ชนิดที่รองรับ (${rule.exts.join(", ").toUpperCase()})`);
  }
  const now = new Date();
  const dir = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}`;
  const storageKey = `${dir}/${randomUUID()}.${ext}`;
  await mkdir(/*turbopackIgnore: true*/ path.join(UPLOAD_DIR, dir), { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ path.join(UPLOAD_DIR, storageKey), buf);
  return { storageKey, mimeType: MIME[ext], sizeBytes: file.size, originalName: file.name.slice(0, 200) };
}

function safePath(key: string) {
  const p = path.resolve(/*turbopackIgnore: true*/ UPLOAD_DIR, key);
  if (!p.startsWith(UPLOAD_DIR + path.sep)) throw new Error("invalid key");
  return p;
}

export const readUpload = (key: string) => readFile(/*turbopackIgnore: true*/ safePath(key));
export const removeUpload = (key: string) => unlink(/*turbopackIgnore: true*/ safePath(key)).catch(() => {});
