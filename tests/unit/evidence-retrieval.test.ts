import { afterEach, describe, expect, it, vi } from "vitest";
import { GoogleFactCheckProvider } from "@/lib/providers/fact-check/google-fact-check";
import { computeCredibilityScore } from "@/lib/pipeline/scoring";
import { submissionIdentity } from "@/lib/pipeline/submission";

vi.mock("@/lib/db/prisma", () => ({ prisma: null }));
vi.mock("@/lib/config/env", () => ({
  getEnv: () => ({ GOOGLE_FACT_CHECK_API_KEY: "test-fixture" }),
}));
afterEach(() => vi.unstubAllGlobals());

describe("Google fact-check adapter with mocked responses", () => {
  const query = { claim: "The example claim is true." };
  it("normalizes review metadata and preserves an explicit rating", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      claims: [{ text: query.claim, claimReview: [{
        publisher: { name: "Example reviewer", site: "example.org" },
        url: "https://example.org/review", textualRating: "False", reviewDate: "2025-01-01T00:00:00Z",
      }] }],
    })));
    const result = await new GoogleFactCheckProvider().search(query);
    expect(result.mode).toBe("live");
    expect(result.data[0]).toMatchObject({ sourceDomain: "example.org", stance: "contradicting" });
    expect(result.data[0].publishedAt?.toISOString()).toBe("2025-01-01T00:00:00.000Z");
  });
  it("distinguishes empty results from malformed responses", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(Response.json({}))
      .mockResolvedValueOnce(Response.json({ claims: "invalid" })));
    const provider = new GoogleFactCheckProvider();
    expect(await provider.search(query)).toMatchObject({ data: [] });
    expect(await provider.search(query)).toMatchObject({ data: [], partial: true });
  });
  it("reports rate limits and timeouts without fabricating evidence", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 429 }))
      .mockRejectedValue(new DOMException("Timed out", "TimeoutError")));
    const provider = new GoogleFactCheckProvider();
    expect(await provider.search(query)).toMatchObject({ data: [], partial: true, partialReason: expect.stringContaining("rate limit") });
    expect(await provider.search(query)).toMatchObject({ data: [], partial: true, partialReason: expect.stringContaining("timed out") });
  });
});

describe("illustrative evidence scoring fixtures", () => {
  const support = { stance: "supporting" as const, trustTier: "T1" as const };
  const contradict = { stance: "contradicting" as const, trustTier: "T1" as const };
  it("leaves conflicting and insufficient evidence unverified", () => {
    expect(computeCredibilityScore({ claim: "An example assertion.", evidence: [support, contradict] }).band)
      .toBe("Unverified / Insufficient Evidence");
    expect(computeCredibilityScore({ claim: "An example assertion.", evidence: [] }).band)
      .toBe("Unverified / Insufficient Evidence");
  });
  it("does not use stale reviews to decide a current claim", () => {
    const old = new Date(Date.now() - 365 * 86400000);
    expect(computeCredibilityScore({
      claim: "The current population is increasing.",
      evidence: [{ ...support, publishedAt: old }, { ...support, publishedAt: old }],
    }).band).toBe("Unverified / Insufficient Evidence");
  });
});

describe("submission identity", () => {
  it("normalizes whitespace and case within the same scope", () => {
    const a = submissionIdentity({ rawInput: "The Earth orbits the Sun.", sessionId: "a" });
    expect(submissionIdentity({ rawInput: "  THE EARTH  orbits the Sun. ", sessionId: "a" })).toBe(a);
    expect(submissionIdentity({ rawInput: "The Earth orbits the Sun.", sessionId: "b" })).not.toBe(a);
    expect(submissionIdentity({ rawInput: "The Earth orbits the Moon.", sessionId: "a" })).not.toBe(a);
    const userA = submissionIdentity({ rawInput: "The Earth orbits the Sun.", userId: "user-a" });
    expect(submissionIdentity({ rawInput: "The Earth orbits the Sun.", userId: "user-b" })).not.toBe(userA);
    expect(submissionIdentity({ rawInput: "https://example.org/Case", sessionId: "a" }))
      .not.toBe(submissionIdentity({ rawInput: "https://example.org/case", sessionId: "a" }));
  });
});
