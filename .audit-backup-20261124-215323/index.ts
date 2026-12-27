import crypto from "node:crypto";
import type { CheckInputType, ProviderMode } from "@prisma/client";
import { createProviders } from "@/lib/providers";
import { repository, type StoredCheck, type StoredEvidenceItem } from "@/lib/store/repository";
import { findMatchingEvidence } from "./evidence-catalog";
import { normalizeClaimText } from "./normalizer";
import { computeCredibilityScore, CURRENT_SCORING_VERSION } from "./scoring";
import { detectUrlPlatform } from "./url-detector";

export interface RunCheckInput {
  rawInput: string;
  inputType?: CheckInputType;
  userId?: string | null;
  sessionId?: string | null;
  forceRefresh?: boolean;
}

export interface RunCheckResponse {
  check: StoredCheck;
  isCached: boolean;
  platform?: string;
  userMessage?: string;
}

function generateHashKey(input: string): string {
  return crypto.createHash("sha256").update(input.trim().toLowerCase()).digest("hex");
}

export async function runVerificationPipeline(input: RunCheckInput): Promise<RunCheckResponse> {
  const trimmed = input.rawInput.trim();

  // EC-01: Empty input
  if (!trimmed) {
    throw new Error("Input cannot be empty. Please provide a URL or claim description.");
  }

  // Determine input type
  const isUrl = input.inputType === "url" || /^https?:\/\//i.test(trimmed);
  const inputType: CheckInputType = isUrl ? "url" : "text";

  // URL Platform & boundary checking
  let platform = "text";
  if (inputType === "url") {
    const urlCheck = detectUrlPlatform(trimmed);
    platform = urlCheck.platform;

    // EC-02: Invalid URL
    if (!urlCheck.isValid) {
      throw new Error(urlCheck.userMessage || "We couldn't open this link. Check the URL or try describing the claim instead.");
    }

    // EC-04: Closed platform or private/paywalled
    if (urlCheck.isRestricted && urlCheck.userMessage) {
      const restrictedCheck: StoredCheck = {
        id: `chk_res_${Date.now()}`,
        userId: input.userId ?? null,
        sessionId: input.sessionId ?? null,
        inputType: "url",
        rawInput: trimmed,
        normalizedClaim: null,
        score: null,
        band: "Unverified / Insufficient Evidence",
        explanation: urlCheck.userMessage,
        scoringVersion: CURRENT_SCORING_VERSION,
        providerMode: "auto",
        status: "partial",
        partialReason: urlCheck.userMessage,
        createdAt: new Date(),
        evidenceItems: [],
      };
      await repository.saveCheck(restrictedCheck);
      return {
        check: restrictedCheck,
        isCached: false,
        platform,
        userMessage: urlCheck.userMessage,
      };
    }
  } else {
    // EC-03: Freeform text under 15 characters
    if (trimmed.length < 15) {
      throw new Error("Claim description must be at least 15 characters to allow meaningful verification.");
    }
  }

  // EC-07: Duplicate check within 30 days (cache check)
  const hashKey = generateHashKey(trimmed);
  if (!input.forceRefresh) {
    const cached = await repository.getCache(hashKey);
    if (cached) {
      return {
        check: cached,
        isCached: true,
        platform,
      };
    }
  }

  // Normalization stage
  const hostname = inputType === "url" ? new URL(trimmed).hostname : undefined;
  const normalizedResult = normalizeClaimText(trimmed, { sourceDomain: hostname, isUrl: inputType === "url" });

  const providers = createProviders();
  const providerMode: ProviderMode = "auto";

  // Retrieve evidence
  const evidenceItems: StoredEvidenceItem[] = [];
  const checkId = `chk_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  // Query catalog / mock knowledge base
  const catalogMatch = findMatchingEvidence(normalizedResult.canonicalClaim);

  for (let i = 0; i < catalogMatch.items.length; i++) {
    const cat = catalogMatch.items[i];
    evidenceItems.push({
      id: `ev_${checkId}_${i + 1}`,
      checkId,
      sourceName: cat.sourceName,
      sourceDomain: cat.sourceDomain,
      url: cat.url,
      trustTier: cat.trustTier,
      contentType: cat.contentType,
      stance: cat.stance,
      summary: cat.summary,
      publishedAt: cat.publishedAt,
      linkStatus: "active",
      createdAt: new Date(),
    });
  }

  // If live fact-check provider is active, query it too
  try {
    const factHits = await providers.factCheck.search({ claim: normalizedResult.canonicalClaim });
    if (factHits.data && factHits.data.length > 0) {
      for (const h of factHits.data) {
        if (!evidenceItems.some((e) => e.url === h.url)) {
          evidenceItems.push({
            id: `ev_live_${checkId}_${evidenceItems.length + 1}`,
            checkId,
            sourceName: h.sourceName,
            sourceDomain: h.sourceDomain,
            url: h.url,
            trustTier: h.trustTier,
            contentType: h.contentType,
            stance: "contradicting", // default stance or classified by LLM
            summary: h.summary,
            publishedAt: h.publishedAt || new Date(),
            linkStatus: "active",
            createdAt: new Date(),
          });
        }
      }
    }
  } catch (err) {
    console.warn("[Pipeline] Fact-check provider query notice:", (err as Error).message);
  }

  // Score computation
  const scoringResult = computeCredibilityScore({
    claim: normalizedResult.canonicalClaim,
    evidence: evidenceItems.map((e) => ({
      stance: e.stance,
      trustTier: e.trustTier,
      confidence: 0.85,
      publishedAt: e.publishedAt,
    })),
    isSatire: normalizedResult.isSatire,
    satireReason: normalizedResult.satireReason,
    isPartial: false,
    isDeveloping: catalogMatch.items.length < 2,
  });

  const checkRecord: StoredCheck = {
    id: checkId,
    userId: input.userId ?? null,
    sessionId: input.sessionId ?? null,
    inputType,
    rawInput: trimmed,
    normalizedClaim: normalizedResult.canonicalClaim,
    score: scoringResult.score,
    band: scoringResult.band,
    explanation: scoringResult.explanation,
    scoringVersion: CURRENT_SCORING_VERSION,
    providerMode,
    status: "complete",
    createdAt: new Date(),
    evidenceItems,
    isSatire: normalizedResult.isSatire,
    isDeveloping: scoringResult.isDeveloping,
  };

  // Persist check & cache
  await repository.saveCheck(checkRecord);
  await repository.setCache(hashKey, checkRecord, 30);

  return {
    check: checkRecord,
    isCached: false,
    platform,
  };
}
