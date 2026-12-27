import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "@/app/api/checks/route";

vi.mock("@/lib/db/prisma", () => ({ prisma: null }));

describe("POST /api/checks", () => {
  it("returns 400 for malformed input instead of starting verification", async () => {
    const request = new NextRequest("http://localhost/api/checks", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ input: "   " }),
    });

    const response = await POST(request);
    const payload = await response.json();

    expect(response.status).toBe(400);
    expect(payload.error.code).toBe("INVALID_INPUT");
  });

  it("returns a successful response with explicit temporary persistence metadata in test mode", async () => {
    const request = new NextRequest("http://localhost/api/checks", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ input: "The city council approved the new public library budget." , inputType: "text" }),
    });

    const response = await POST(request);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.data.rawInput).toContain("city council");
    expect(payload.persistence).toEqual({ mode: "memory", durable: false });
  });
});

describe("GET /api/checks access scope", () => {
  it("does not expose all users' records to an anonymous request", async () => {
    const request = new NextRequest("http://localhost/api/checks", { method: "GET" });
    const response = await GET(request);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.data).toEqual([]);
  });
});
