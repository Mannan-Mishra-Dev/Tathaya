import { describe, expect, it } from "vitest";
import { signAccessToken, verifyToken } from "@/lib/auth/jwt";
import { getServerSession } from "@/lib/auth/session";
import { NextRequest } from "next/server";

describe("security & authentication", () => {
  it("generates and cryptographically verifies a valid JWT token", async () => {
    const payload = {
      userId: "usr_test_123",
      email: "researcher@tathya.io",
      role: "registered" as const,
      displayName: "Researcher",
    };

    const token = await signAccessToken(payload);
    expect(token).toBeTypeOf("string");
    expect(token.split(".").length).toBe(3);

    const verified = await verifyToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.userId).toBe(payload.userId);
    expect(verified?.email).toBe(payload.email);
    expect(verified?.role).toBe("registered");
  });

  it("rejects forged or tampered JWT tokens", async () => {
    const validToken = await signAccessToken({
      userId: "usr_admin",
      email: "admin@tathya.io",
      role: "admin",
    });

    const parts = validToken.split(".");
    // Tamper with payload
    const tamperedPayload = Buffer.from(JSON.stringify({ userId: "usr_admin", role: "admin" })).toString("base64url");
    const tamperedToken = `${parts[0]}.${tamperedPayload}.${parts[2]}`;

    const verified = await verifyToken(tamperedToken);
    expect(verified).toBeNull();
  });

  it("getServerSession rejects unauthenticated requests with no token", async () => {
    const request = new NextRequest("http://localhost:3000/api/checks");
    const session = await getServerSession(request);

    expect(session.isAuthenticated).toBe(false);
    expect(session.role).toBe("anonymous");
    expect(session.user).toBeNull();
  });

  it("getServerSession ignores spoofed plaintext role cookies and requires valid JWT", async () => {
    // An attacker sending tathya_role=admin cookie without valid tathya_token
    const request = new NextRequest("http://localhost:3000/api/checks", {
      headers: {
        cookie: "tathya_role=admin; tathya_userId=usr_fake_admin",
      },
    });

    const session = await getServerSession(request);
    expect(session.isAuthenticated).toBe(false);
    expect(session.role).toBe("anonymous");
    expect(session.userId).toBeUndefined();
  });

  it("getServerSession authenticates valid Bearer token", async () => {
    const token = await signAccessToken({
      userId: "usr_admin_123",
      email: "admin@tathya.io",
      role: "admin",
    });

    const request = new NextRequest("http://localhost:3000/api/checks", {
      headers: {
        authorization: `Bearer ${token}`,
      },
    });

    const session = await getServerSession(request);
    expect(session.isAuthenticated).toBe(true);
    expect(session.role).toBe("admin");
    expect(session.userId).toBe("usr_admin_123");
  });
});
