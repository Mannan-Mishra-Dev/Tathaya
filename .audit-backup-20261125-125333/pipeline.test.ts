import { describe, expect, it } from "vitest";
import { detectUrlPlatform } from "@/lib/pipeline/url-detector";
import { normalizeClaimText } from "@/lib/pipeline/normalizer";
import { computeCredibilityScore } from "@/lib/pipeline/scoring";
import { runVerificationPipeline } from "@/lib/pipeline";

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
      evidence: [{ stance: "contradicting", trustTier: "T1", confidence: 0.5 }],
    });
    expect(res.score).toBe(50);
    expect(res.band).toBe("Unverified / Insufficient Evidence");
  });

  it("scores high and assigns Likely Genuine for strong T1 supporting sources", () => {
    const res = computeCredibilityScore({
      claim: "ISRO launched satellite",
      evidence: [
        { stance: "supporting", trustTier: "T1", confidence: 0.95 },
        { stance: "supporting", trustTier: "T2", confidence: 0.9 },
      ],
    });
    expect(res.score).toBeGreaterThanOrEqual(80);
    expect(res.band).toBe("Likely Genuine");
  });

  it("scores low and assigns Likely Fabricated for debunked claims", () => {
    const res = computeCredibilityScore({
      claim: "Garlic cures pneumonia",
      evidence: [
        { stance: "contradicting", trustTier: "T1", confidence: 0.95 },
        { stance: "contradicting", trustTier: "T1", confidence: 0.9 },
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
