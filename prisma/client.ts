import { PrismaClient } from "@prisma/client";

/** เซิร์ฟเวอร์ Postgres ใช้ร่วมกับหลายระบบ — จำกัด connection pool ถ้ายังไม่ได้กำหนดใน DATABASE_URL */
export function databaseUrl(limit = Number(process.env.DB_CONNECTION_LIMIT ?? 3)): string | undefined {
  const url = process.env.DATABASE_URL;
  if (!url || /[?&]connection_limit=/.test(url)) return url;
  return url + (url.includes("?") ? "&" : "?") + `connection_limit=${limit}`;
}

export function createPrisma(limit?: number) {
  return new PrismaClient({ datasourceUrl: databaseUrl(limit) });
}
