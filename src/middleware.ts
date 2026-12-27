import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth/jwt";
import { evaluateAccess, anonymousContext, type AuthContext } from "@/lib/middleware/auth";
import { getRequiredRole } from "@/lib/middleware/route-registry";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/logo") ||
    pathname.match(/\.(ico|png|svg|jpg|jpeg|webp|woff2?)$/)
  ) {
    return NextResponse.next();
  }

  const required = getRequiredRole(pathname);

  if (!required) {
    return NextResponse.json(
      { error: { code: "ROUTE_UNREGISTERED", message: "This route is not registered for access control." } },
      { status: 500 },
    );
  }

  // Cryptographically verify session token from httpOnly cookie or Authorization header
  let token = request.cookies.get("tathya_token")?.value;
  if (!token) {
    const authHeader = request.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7).trim();
    }
  }

  let authContext: AuthContext = anonymousContext();

  if (token) {
    const payload = await verifyToken(token);
    if (payload && payload.userId && payload.role && ["registered", "admin"].includes(payload.role)) {
      authContext = {
        role: payload.role,
        userId: payload.userId,
      };
    }
  }

  const decision = evaluateAccess(pathname, authContext);

  if (!decision.allowed && decision.redirectTo && !pathname.startsWith("/api/")) {
    return NextResponse.redirect(new URL(decision.redirectTo, request.url));
  }

  if (!decision.allowed && pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "You do not have permission to access this resource." } },
      { status: 403 },
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
