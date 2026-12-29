import { prisma } from "./prisma";

export type DatabaseFailure = "configuration_missing" | "authentication_failed" | "timeout" | "migration_required" | "disconnected" | "operation_failed";

export function databaseFailure(error: unknown): DatabaseFailure {
  const e = error as { code?: string; errorCode?: string; message?: string } | null;
  const code = e?.errorCode ?? e?.code;
  const message = String(e?.message ?? "").toLowerCase();
  if (code === "P1000" || message.includes("authentication failed")) return "authentication_failed";
  if (code === "P1002" || code === "P2024" || code === "P1008" || message.includes("timed out")) return "timeout";
  if (code === "P2021" || code === "P2022" || code === "P3009") return "migration_required";
  if (code === "P1001" || code === "P1017" || message.includes("can't reach database server")) return "disconnected";
  return "operation_failed";
}

export async function checkDatabase(): Promise<{ connected: true } | { connected: false; reason: DatabaseFailure }> {
  if (!prisma) return { connected: false, reason: "configuration_missing" };
  try {
    await prisma.$queryRaw`SELECT 1`;
    // Check an application table as well as the connection itself.
    await prisma.check.findFirst({ select: { id: true, status: true } });
    return { connected: true };
  } catch (error) {
    const reason = databaseFailure(error);
    console.error(`[Database] Health check failed: ${reason}`);
    return { connected: false, reason };
  }
}
