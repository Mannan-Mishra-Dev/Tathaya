import { PrismaClient } from "@prisma/client";
import { hasDatabase } from "@/lib/config/env";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

function createPrismaClient(): PrismaClient | null {
  if (!hasDatabase()) return null;
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production" && prisma) {
  globalForPrisma.prisma = prisma;
}

export function getPrisma(): PrismaClient {
  if (!prisma) {
    throw new Error("Database is not configured. Set DATABASE_URL in your environment.");
  }
  return prisma;
}
