import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { DISCOVERED_ROUTE_PLACEHOLDERS, ROUTE_REGISTRY, getRequiredRole, matchRoute } from "@/lib/middleware/route-registry";

function collectAppRoutes(dir: string, base = ""): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const routes: string[] = [];

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      routes.push(...collectAppRoutes(full, `${base}/${entry.name}`));
      continue;
    }
    if (entry.name === "page.tsx" || entry.name === "page.ts") {
      const route = base || "/";
      routes.push(route.replace(/\/+/g, "/"));
    }
    if (entry.name === "route.ts" || entry.name === "route.tsx") {
      const route = base || "/";
      routes.push(route.replace(/\/+/g, "/"));
    }
  }

  return routes;
}

describe("route-registry", () => {
  it("matches exact and wildcard routes", () => {
    expect(getRequiredRole("/")).toBe("anonymous");
    expect(getRequiredRole("/history")).toBe("registered");
    expect(getRequiredRole("/history/abc123")).toBe("registered");
    expect(getRequiredRole("/admin/reports")).toBe("admin");
    expect(matchRoute("/api/health")?.minRole).toBe("anonymous");
  });

  it("every discovered app route has a registry declaration", () => {
    const appDir = path.join(process.cwd(), "src", "app");
    const discovered = collectAppRoutes(appDir);

    const missing = discovered.filter((route) => !getRequiredRole(route));

    expect(missing, `Unregistered routes: ${missing.join(", ")}`).toEqual([]);
  });

  it("registry covers planned placeholder routes", () => {
    for (const route of DISCOVERED_ROUTE_PLACEHOLDERS) {
      expect(getRequiredRole(route)).toBeDefined();
    }
  });

  it("every registry entry declares a minRole", () => {
    for (const entry of ROUTE_REGISTRY) {
      expect(entry.minRole).toBeTruthy();
      expect(entry.pattern).toBeTruthy();
    }
  });
});
