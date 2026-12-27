import { describe, expect, it } from "vitest";
import { createProviders } from "@/lib/providers";

describe("providers", () => {
  it("boots with mock providers when no API keys", async () => {
    delete process.env.GOOGLE_AI_API_KEY;
    delete process.env.GOOGLE_FACT_CHECK_API_KEY;
    process.env.PROVIDER_MODE = "mock";

    const bundle = createProviders();
    expect(bundle.modes.llm).toBe("mock");
    expect(bundle.modes.factCheck).toBe("mock");

    const normalized = await bundle.llm.normalizeClaim({
      rawText: "A viral WhatsApp forward claims the moon is made of cheese.",
    });
    expect(normalized.data.text).toContain("moon");

    const factChecks = await bundle.factCheck.search({ claim: normalized.data.text });
    expect(factChecks.data.length).toBeGreaterThan(0);
    expect(factChecks.mode).toBe("mock");
  });
});
