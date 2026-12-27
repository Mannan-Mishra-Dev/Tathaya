import { describe, expect, it } from "vitest";
import { createProviders } from "@/lib/providers";
import { stanceFromRating } from "@/lib/providers/fact-check/google-fact-check";

describe("providers", () => {
  it("maps only clear fact-check ratings to a claim stance", () => {
    expect(stanceFromRating("True")).toBe("supporting");
    expect(stanceFromRating("Mostly False")).toBe("related");
    expect(stanceFromRating("Misleading")).toBe("related");
    expect(stanceFromRating(undefined)).toBe("related");
  });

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
    expect(factChecks.data).toEqual([]);
    expect(factChecks.mode).toBe("mock");

    const news = await bundle.newsSearch.search({ claim: normalized.data.text });
    expect(news.data).toEqual([]);
    const page = await bundle.pageFetcher.fetch("https://example.com/story");
    expect(page.data.blocked).toBe(true);
    expect(page.data.snippet).toBeUndefined();

    const classified = await bundle.llm.classifyEvidence({ claim: normalized.data.text, evidence: [
      { sourceName: "Unknown", sourceDomain: "unknown.example", url: "https://unknown.example/review", trustTier: "T3", contentType: "article", summary: "Example" },
    ] });
    expect(classified.data[0].stance).toBe("related");
    expect(classified.data[0].confidence).toBe(0);
  });
});
