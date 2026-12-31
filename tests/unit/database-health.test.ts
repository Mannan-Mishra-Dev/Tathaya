import { describe, expect, it, vi } from "vitest";

const { client } = vi.hoisted(() => ({
  client: {
    $queryRaw: vi.fn(),
    check: { findFirst: vi.fn() },
  },
}));
vi.mock("@/lib/db/prisma", () => ({ prisma: client }));
import { checkDatabase, databaseFailure } from "@/lib/db/health";
import { GET } from "@/app/api/health/database/route";

describe("database health", () => {
  it("checks connectivity and the application table", async () => {
    client.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);
    client.check.findFirst.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "connected", database: "available" });
    expect(client.check.findFirst).toHaveBeenCalledWith({ select: { id: true, status: true } });
  });

  it("reports an unavailable schema without returning internal details", async () => {
    client.check.findFirst.mockRejectedValueOnce({ code: "P2021", message: "internal detail" });
    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      status: "disconnected", database: "unavailable", reason: "migration_required",
    });
  });

  it("classifies connection failures", async () => {
    client.$queryRaw.mockRejectedValueOnce({ errorCode: "P1001" });
    expect(await checkDatabase()).toEqual({ connected: false, reason: "disconnected" });
    expect(databaseFailure({ code: "P2024" })).toBe("timeout");
    expect(databaseFailure({ errorCode: "P1000" })).toBe("authentication_failed");
  });
});
