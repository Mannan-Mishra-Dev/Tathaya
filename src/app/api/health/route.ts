import { NextResponse } from "next/server";
import { hasDatabase, hasRedis } from "@/lib/config/env";
import { getPrisma, prisma } from "@/lib/db/prisma";
import { getRedis, isRedisConfigured } from "@/lib/redis/client";
import { createProviders, getAggregateProviderMode } from "@/lib/providers";
import { ROUTE_REGISTRY } from "@/lib/middleware/route-registry";

export const dynamic = "force-dynamic";

export async function GET() {
  const checks: Record<string, "healthy" | "unhealthy" | "skipped"> = {
    database: "skipped",
    redis: "skipped",
    providers: "healthy",
  };

  if (hasDatabase() && prisma) {
    try {
      await getPrisma().$queryRaw`SELECT 1`;
      checks.database = "healthy";
    } catch {
      checks.database = "unhealthy";
    }
  } else {
    checks.database = "unhealthy";
  }

  if (isRedisConfigured()) {
    try {
      const pong = await getRedis().ping();
      checks.redis = pong === "PONG" ? "healthy" : "unhealthy";
    } catch {
      checks.redis = "unhealthy";
    }
  } else {
    checks.redis = "unhealthy";
  }

  const providers = createProviders();
  const providerMode = getAggregateProviderMode(providers);

  const healthy =
    checks.database === "healthy" &&
    checks.redis === "healthy" &&
    checks.providers === "healthy";

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      version: process.env.npm_package_version ?? "0.1.0",
      scoringVersion: process.env.SCORING_VERSION ?? "1.0.0",
      providerMode,
      providerModes: providers.modes,
      routesRegistered: ROUTE_REGISTRY.length,
      checks,
      timestamp: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503 },
  );
}
