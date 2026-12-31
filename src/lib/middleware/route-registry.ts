import type { Role } from "@/lib/auth/roles";

export interface RouteDeclaration {
  /** Glob-style path pattern matched by middleware */
  pattern: string;
  /** Minimum role required */
  minRole: Role;
  /** Human-readable label for tests/docs */
  description: string;
}

/**
 * Central registry of every routable path and its minimum role.
 * Adding a route WITHOUT an entry here must fail CI (see route-registry.test.ts).
 */
export const ROUTE_REGISTRY: RouteDeclaration[] = [
  { pattern: "/", minRole: "anonymous", description: "Home / chat shell" },
  { pattern: "/about", minRole: "anonymous", description: "About page" },
  { pattern: "/contact", minRole: "anonymous", description: "Contact Us" },
  { pattern: "/privacy", minRole: "anonymous", description: "Privacy Policy" },
  { pattern: "/terms", minRole: "anonymous", description: "Terms of Service" },
  { pattern: "/auth", minRole: "anonymous", description: "Login / signup" },
  { pattern: "/history", minRole: "registered", description: "Check history" },
  { pattern: "/history/*", minRole: "registered", description: "Historical check detail" },
  { pattern: "/admin", minRole: "admin", description: "Admin dashboard" },
  { pattern: "/admin/*", minRole: "admin", description: "Admin sub-pages" },
  { pattern: "/api/health", minRole: "anonymous", description: "Health check" },
  { pattern: "/api/health/database", minRole: "anonymous", description: "Database health check" },
  { pattern: "/api/checks", minRole: "anonymous", description: "Create check (rate-limited)" },
  { pattern: "/api/checks/*", minRole: "anonymous", description: "Check detail / actions" },
  { pattern: "/api/auth/*", minRole: "anonymous", description: "Auth endpoints" },
  { pattern: "/api/contact", minRole: "anonymous", description: "Contact form submit" },
  { pattern: "/api/admin/*", minRole: "admin", description: "Admin API" },
];

export function matchRoute(pathname: string): RouteDeclaration | undefined {
  const clean = pathname.split("?")[0] || "/";
  const normalized = clean === "/" ? "/" : clean.replace(/\/$/, "");

  const exact = ROUTE_REGISTRY.find((r) => {
    const p = r.pattern === "/" ? "/" : r.pattern.replace(/\/$/, "");
    return p === normalized;
  });
  if (exact) return exact;

  return ROUTE_REGISTRY.find((route) => {
    if (!route.pattern.includes("*")) return false;
    const prefix = route.pattern.replace(/\*$/, "").replace(/\/$/, "");
    return normalized === prefix || normalized.startsWith(`${prefix}/`);
  });
}

export function getRequiredRole(pathname: string): Role | undefined {
  return matchRoute(pathname)?.minRole;
}

/** Used by tests to enumerate Next.js app routes on disk */
export const DISCOVERED_ROUTE_PLACEHOLDERS = [
  "/",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/auth",
  "/history",
  "/admin",
  "/api/health",
] as const;
