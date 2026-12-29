import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    claimCache: { findUnique: vi.fn().mockResolvedValue(null) },
    check: {
      create: vi.fn().mockRejectedValue(new Error("connection refused")),
    },
  },
}));

vi.mock("@/lib/db/prisma", () => ({ prisma: prismaMock }));

import { POST } from "@/app/api/checks/route";

describe("POST /api/checks persistence failures", () => {
  it("returns 503 and does not report a successful memory-only save", async () => {
    const request = new NextRequest("http://localhost/api/checks", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        input: "The city council approved the new public library budget.",
        inputType: "text",
      }),
    });

    const response = await POST(request);
    const payload = await response.json();

    expect(response.status).toBe(503);
    expect(payload.error.code).toBe("PERSISTENCE_UNAVAILABLE");
    expect(payload.error.message).not.toContain("connection refused");
    expect(prismaMock.check.create).toHaveBeenCalledOnce();
  });
});
