import { PrismaClient } from "@prisma/client";
import { hasDatabase } from "@/lib/config/env";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

// Prisma's PostgreSQL connector reads these pool settings from the URL.
// Preserve provider-specific options and explicit deployment overrides.
function databaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (!["postgres:", "postgresql:"].includes(url.protocol)) return undefined;
    for (const [key, value] of Object.entries({
      connection_limit: process.env.DB_CONNECTION_LIMIT || "5",
      pool_timeout: process.env.DB_POOL_TIMEOUT || "10",
      connect_timeout: process.env.DB_CONNECT_TIMEOUT || "5",
    })) {
      if (!url.searchParams.has(key) && /^\d+$/.test(value) && Number(value) > 0) {
        url.searchParams.set(key, value);
      }
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

function createPrismaClient(): PrismaClient | null {
  if (!hasDatabase()) return null;
  const url = databaseUrl();
  if (!url) return null;
  return new PrismaClient({
    datasourceUrl: url,
    log: [],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (prisma) {
  globalForPrisma.prisma = prisma;
}

export function getPrisma(): PrismaClient {
  if (!prisma) {
    throw new Error("Database is not configured. Set DATABASE_URL in your environment.");
  }
  return prisma;
}
