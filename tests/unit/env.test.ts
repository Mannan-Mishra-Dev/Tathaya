import { describe, expect, it } from "vitest";
import { getEnv } from "@/lib/config/env";

describe("env", () => {
  it("parses defaults in test mode", () => {
    const env = getEnv();
    expect(env.PROVIDER_MODE).toBe("mock");
    expect(env.SCORING_VERSION).toBeTruthy();
    expect(env.ACCESS_TOKEN_TTL_MINUTES).toBeGreaterThanOrEqual(15);
    expect(env.ACCESS_TOKEN_TTL_MINUTES).toBeLessThanOrEqual(30);
  });
});
