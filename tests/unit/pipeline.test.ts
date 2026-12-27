import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/db/prisma", () => ({ prisma: null }));
import { detectUrlPlatform } from "@/lib/pipeline/url-detector";
import { normalizeClaimText } from "@/lib/pipeline/normalizer";
import { computeCredibilityScore } from "@/lib/pipeline/scoring";
import { runVerificationPipeline } from "@/lib/pipeline";
import { extractCandidateClaims } from "@/lib/pipeline/claims";
import { isEvidenceRelevant } from "@/lib/pipeline/evidence-relevance";

describe("pipeline - url detector", () => {
  it("correctly flags closed platforms like WhatsApp (EC-04)", () => {
    const res = detectUrlPlatform("https://wa.me/1234567890");
    expect(res.platform).toBe("whatsapp");
    expect(res.isClosedPlatform).toBe(true);
    expect(res.isRestricted).toBe(true);
  });

  it("detects video platforms like YouTube", () => {
    const res = detectUrlPlatform("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(res.platform).toBe("youtube");
    expect(res.isValid).toBe(true);
  });

  it("identifies invalid or malformed URLs (EC-02)", () => {
    const res = detectUrlPlatform("htt://not-a-valid-url");
    expect(res.isValid).toBe(false);
  });

  it("blocks SSRF targets: localhost, loopback, private subnets, and cloud metadata", () => {
    expect(detectUrlPlatform("http://127.0.0.1/admin").isValid).toBe(false);
    expect(detectUrlPlatform("http://169.254.169.254/latest/meta-data").isValid).toBe(false);
    expect(detectUrlPlatform("http://10.0.1.5:8080/internal").isValid).toBe(false);
    expect(detectUrlPlatform("http://192.168.1.1/router").isValid).toBe(false);
    expect(detectUrlPlatform("http://localhost.internal").isValid).toBe(false);
  });
});

describe("pipeline - claim normalizer", () => {
  it("cleans clickbait emoji and sensationalist headers", () => {
    const res = normalizeClaimText("🚨 BREAKING NEWS: Scientists discover miracle cure! #health");
    expect(res.canonicalClaim).toContain("Scientists discover miracle cure!");
    expect(res.canonicalClaim).not.toContain("🚨");
    expect(res.canonicalClaim).not.toContain("#health");
  });

  it("flags known satirical publications (EC-10)", () => {
    const res = normalizeClaimText("Study finds people enjoy sleep", { sourceDomain: "theonion.com" });
    expect(res.isSatire).toBe(true);
  });

  it("detects Hindi devanagari script", () => {
    const res = normalizeClaimText("यह खबर पूरी तरह से असत्य और भ्रामक है।");
    expect(res.language).toBe("hi");
  });
});

describe("pipeline - claim-level retrieval guards", () => {
  it("extracts separate factual sentences and leaves opinions out", () => {
    const result = extractCandidateClaims(
      "Venus is the hottest planet in the solar system. Mercury is the hottest planet in the solar system. Dr. Rao reported Jupiter is the largest planet in the solar system. I think Venus is prettier than Mercury.",
    );
    expect(result.claims.map((claim) => claim.text)).toHaveLength(3);
    expect(result.claims[0].text).toContain("Venus");
    expect(result.claims[1].text).toContain("Mercury");
    expect(result.claims[2].text).toContain("Dr. Rao");
  });

  it("requires claim text overlap and compatible negation before accepting evidence", () => {
    expect(isEvidenceRelevant("Venus is the hottest planet", "Venus is the hottest planet.")).toBe(true);
    expect(isEvidenceRelevant("Venus is the hottest planet", "Blue whales are the largest animals")).toBe(false);
    expect(isEvidenceRelevant("The Moon makes its own light", "The Moon does not make its own light")).toBe(false);
    expect(isEvidenceRelevant("Mars has two moons", "Mars has three moons")).toBe(false);
  });

  it("bounds claim searches and reports omitted candidates", () => {
    const sentences = Array.from({ length: 30 }, (_, index) => `Verified statement number ${index + 1} describes a distinct event.`).join(" ");
    const result = extractCandidateClaims(sentences);
    expect(result.claims).toHaveLength(5);
    expect(result.omittedCount).toBe(25);

    const longStatement = `This documented scientific statement ${"contains contextual detail ".repeat(30)} remains over the safe per-claim limit.`;
    expect(extractCandidateClaims(longStatement).omittedCount).toBe(1);
  });
});

describe("pipeline - credibility scoring engine", () => {
  it("assigns Satire band with null score for satire (EC-10)", () => {
    const res = computeCredibilityScore({
      claim: "The Onion article",
      evidence: [],
      isSatire: true,
      satireReason: "The Onion satire source",
    });
    expect(res.score).toBeNull();
    expect(res.band).toBe("Satire / Opinion — Not Scored");
  });

  it("forces 45-54% Unverified band on thin or zero evidence (EC-08)", () => {
    const res = computeCredibilityScore({
      claim: "Obscure rumor with zero sources",
      evidence: [],
    });
    expect(res.score).toBe(50);
    expect(res.band).toBe("Unverified / Insufficient Evidence");
  });

  it("does not make a definitive claim from one review", () => {
    const res = computeCredibilityScore({
      claim: "A claim reviewed by one publisher",
      evidence: [{ stance: "contradicting", trustTier: "T1" }],
    });
    expect(res.score).toBe(50);
    expect(res.band).toBe("Unverified / Insufficient Evidence");
  });

  it("scores high and assigns Likely Genuine for strong T1 supporting sources", () => {
    const res = computeCredibilityScore({
      claim: "ISRO launched satellite",
      evidence: [
        { stance: "supporting", trustTier: "T1" },
        { stance: "supporting", trustTier: "T2" },
      ],
    });
    expect(res.score).toBeGreaterThanOrEqual(80);
    expect(res.band).toBe("Likely Genuine");
  });

  it("scores low and assigns Likely Fabricated for debunked claims", () => {
    const res = computeCredibilityScore({
      claim: "Garlic cures pneumonia",
      evidence: [
        { stance: "contradicting", trustTier: "T1" },
        { stance: "contradicting", trustTier: "T1" },
      ],
    });
    expect(res.score).toBeLessThanOrEqual(20);
    expect(res.band).toBe("Likely Fabricated");
  });
});

describe("pipeline - URL handling", () => {
  it("returns an explicit partial result when article extraction is unavailable", async () => {
    const result = await runVerificationPipeline({ rawInput: "https://example.com/news/story", inputType: "url" });
    expect(result.check.status).toBe("partial");
    expect(result.check.score).toBeNull();
    expect(result.check.normalizedClaim).toBeNull();
    expect(result.check.evidenceItems).toEqual([]);
  });
});

describe("evidence attribution regressions", () => {
  it.each([
    ["India defeated Australia", "Australia defeated India"],
    ["Mars has two moons", "Mars has three moons"],
    ["The Moon is a planet", "The Moon is not a planet"],
    ["The rate rose by 5%", "The rate rose by 5"],
  ])("rejects a different assertion", (claim, review) => {
    expect(isEvidenceRelevant(claim, review)).toBe(false);
  });
  it("does not count contextual results as decisive reviews", () => {
    const result = computeCredibilityScore({ claim: "Mars has two moons", evidence: [
      { stance: "supporting", trustTier: "T1" },
      { stance: "related", trustTier: "T1" },
    ] });
    expect(result.band).toBe("Unverified / Insufficient Evidence");
  });
});

it("keeps conflicting reviews unverified even when their tiers differ", () => {
  const result = computeCredibilityScore({ claim: "A disputed statement", evidence: [
    { stance: "supporting", trustTier: "T1" },
    { stance: "contradicting", trustTier: "T3" },
  ] });
  expect(result.band).toBe("Unverified / Insufficient Evidence");
});
