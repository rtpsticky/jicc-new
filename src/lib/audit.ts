import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export async function audit(
  userId: number | null | undefined,
  action: string,
  entity: string,
  entityId?: string | number | null,
  detail?: Prisma.InputJsonValue,
) {
  try {
    await prisma.auditLog.create({
      data: { userId: userId ?? null, action, entity, entityId: entityId == null ? null : String(entityId), detail },
    });
  } catch (e) {
    console.error("audit log failed", e);
  }
}
