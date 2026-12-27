import type { NextRequest } from "next/server";
import { verifyToken, type TokenPayload } from "./jwt";
import type { Role } from "./roles";

export interface SessionContext {
  user: TokenPayload | null;
  userId?: string;
  role: Role;
  isAuthenticated: boolean;
}

/**
 * Server-side session verification.
 * Cryptographically validates JWT from the httpOnly 'tathya_token' cookie
 * or an Authorization: Bearer <token> header.
 *
 * Never trusts client-writable cookies like 'tathya_role'.
 */
export async function getServerSession(request: NextRequest): Promise<SessionContext> {
  let token: string | undefined;

  // 1. Check Authorization header
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.substring(7).trim();
  }

  // 2. Fall back to secure httpOnly cookie
  if (!token) {
    token = request.cookies.get("tathya_token")?.value;
  }

  if (!token) {
    return {
      user: null,
      role: "anonymous",
      isAuthenticated: false,
    };
  }

  const payload = await verifyToken(token);
  if (!payload || !payload.userId || !payload.role) {
    return {
      user: null,
      role: "anonymous",
      isAuthenticated: false,
    };
  }

  return {
    user: payload,
    userId: payload.userId,
    role: payload.role,
    isAuthenticated: true,
  };
}
