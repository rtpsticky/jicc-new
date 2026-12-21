import "server-only";
import { PrismaClient } from "@prisma/client";
import { databaseUrl } from "../../prisma/client";

const g = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  g.prisma ??
  new PrismaClient({
    datasourceUrl: databaseUrl(Number(process.env.DB_CONNECTION_LIMIT ?? 5)),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") g.prisma = prisma;
