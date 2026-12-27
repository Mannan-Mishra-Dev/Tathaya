import { describe, expect, it, beforeEach } from "vitest";
import { resolveProviderMode, recordProviderModes } from "@/lib/config/provider-mode";

describe("provider-mode", () => {
  beforeEach(() => {
    process.env.PROVIDER_MODE = "auto";
  });

  it("auto uses live when key exists", () => {
    expect(resolveProviderMode(true)).toBe("live");
    expect(resolveProviderMode(false)).toBe("mock");
  });

  it("mock mode always returns mock", () => {
    process.env.PROVIDER_MODE = "mock";
    expect(resolveProviderMode(true)).toBe("mock");
  });

  it("records aggregate mode", () => {
    expect(recordProviderModes({ a: "mock", b: "mock" })).toBe("mock");
    expect(recordProviderModes({ a: "live", b: "live" })).toBe("live");
    expect(recordProviderModes({ a: "live", b: "mock" })).toBe("auto");
  });
});
