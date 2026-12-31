import crypto from "node:crypto";
import type { CheckInputType, ProviderMode } from "@prisma/client";
import type { ProviderReport } from "@/lib/providers/retrieval-status";
import { createProviders, getAggregateProviderMode } from "@/lib/providers";
import { repository, type StoredCheck, type StoredEvidenceItem } from "@/lib/store/repository";
import { getEnv } from "@/lib/config/env";
import { extractCandidateClaims } from "./claims";
import { isEvidenceRelevant } from "./evidence-relevance";
import { normalizeClaimText } from "./normalizer";
import { computeCredibilityScore, CURRENT_SCORING_VERSION, type ScoringResult } from "./scoring";
import { detectUrlPlatform } from "./url-detector";

export interface RunCheckInput {
  rawInput: string;
  inputType?: CheckInputType;
  userId?: string | null;
  sessionId?: string | null;
  forceRefresh?: boolean;
  persistCheck?: (check: StoredCheck) => Promise<StoredCheck>;
}

export interface RunCheckResponse {
  check: StoredCheck;
  isCached: boolean;
  platform?: string;
  userMessage?: string;
}

export class InvalidVerificationInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidVerificationInputError";
  }
}

function generateHashKey(input: string): string {
  const dateKey = new Date().toISOString().slice(0, 10);
  return crypto
    .createHash("sha256")
    .update(`${CURRENT_SCORING_VERSION}:${dateKey}:${input.trim().toLowerCase()}`)
    .digest("hex");
}

function summarizeClaimResults(
  claims: Array<{ text: string; result: ScoringResult }>,
  hasUnverifiedClaims: boolean,
): ScoringResult {
  const decided = claims.filter(({ result }) => result.score !== null && result.score !== 50);
  const genuine = decided.some(({ result }) => result.score! > 50);
  const falseClaim = decided.some(({ result }) => result.score! < 50);
  const breakdown = claims.reduce<ScoringResult["breakdown"]>(
    (total, { result }) => ({
      supportingWeight: total.supportingWeight + result.breakdown.supportingWeight,
      contradictingWeight: total.contradictingWeight + result.breakdown.contradictingWeight,
      totalEvidenceCount: total.totalEvidenceCount + result.breakdown.totalEvidenceCount,
      supportingCount: total.supportingCount + result.breakdown.supportingCount,
      contradictingCount: total.contradictingCount + result.breakdown.contradictingCount,
      relatedCount: total.relatedCount + result.breakdown.relatedCount,
    }),
    { supportingWeight: 0, contradictingWeight: 0, totalEvidenceCount: 0, supportingCount: 0, contradictingCount: 0, relatedCount: 0 },
  );

  let score = 50;
  let band: ScoringResult["band"] = "Unverified / Insufficient Evidence";
  let verdictLabel = "Unverified / Insufficient Evidence";
  if (decided.length > 0 && genuine !== falseClaim) {
    const average = Math.round(decided.reduce((sum, item) => sum + (item.result.score ?? 50), 0) / decided.length);
    if (genuine) {
      score = Math.min(average, hasUnverifiedClaims ? 74 : average);
      band = score >= 80 ? "Likely Genuine" : "Leans Genuine — Some Uncertainty";
      verdictLabel = band;
    } else {
      score = Math.max(average, hasUnverifiedClaims ? 25 : average);
      band = score <= 20 ? "Likely Fabricated" : "Leans Fabricated — Some Uncertainty";
      verdictLabel = band;
    }
  }

  const lines = claims.map(({ text, result }) => `• “${text}” — ${result.band}`);
  const explanation = genuine && falseClaim
    ? `The submitted text contains claims with conflicting evidence. ${lines.join(" ")}`
    : decided.length === 0
      ? `No claim in this submission has enough relevant independent fact-check evidence for a verdict. ${lines.join(" ")}`
      : `Claims were searched and assessed individually. ${lines.join(" ")}`;

  return {
    score,
    band,
    verdictLabel,
    explanation,
    scoringVersion: CURRENT_SCORING_VERSION,
    isDeveloping: false,
    isPartial: false,
    breakdown,
  };
}

export async function runVerificationPipeline(input: RunCheckInput): Promise<RunCheckResponse> {
  const saveCheck = input.persistCheck ?? ((check: StoredCheck) => repository.saveCheck(check));
  const trimmed = input.rawInput.trim();

  // EC-01: Empty input
  if (!trimmed) {
    throw new InvalidVerificationInputError("Input cannot be empty. Please provide a URL or claim description.");
  }
  if (trimmed.length > 10_000) {
    throw new InvalidVerificationInputError("Input is too long. Please submit no more than 10,000 characters.");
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
      throw new InvalidVerificationInputError(urlCheck.userMessage || "We couldn't open this link. Check the URL or try describing the claim instead.");
    }

    // EC-04: Closed platform or private/paywalled
    if (urlCheck.isRestricted && urlCheck.userMessage) {
      const restrictedCheck: StoredCheck = {
        id: `chk_res_${crypto.randomUUID()}`,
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
      await saveCheck(restrictedCheck);
      return {
        check: restrictedCheck,
        isCached: false,
        platform,
        userMessage: urlCheck.userMessage,
      };
    }

    // This application currently has no live article extractor. Never treat a URL
    // string or a mock snippet as the article's factual content.
    const message = "This link could not be analyzed because article text extraction is unavailable. Describe the claim in your own words instead.";
    const partialCheck: StoredCheck = {
      id: `chk_url_${crypto.randomUUID()}`,
      userId: input.userId ?? null,
      sessionId: input.sessionId ?? null,
      inputType: "url",
      rawInput: trimmed,
      normalizedClaim: null,
      score: null,
      band: "Unverified / Insufficient Evidence",
      explanation: message,
      scoringVersion: CURRENT_SCORING_VERSION,
      providerMode: "auto",
      status: "partial",
      partialReason: message,
      createdAt: new Date(),
      evidenceItems: [],
    };
    await saveCheck(partialCheck);
    return { check: partialCheck, isCached: false, platform, userMessage: message };
  } else {
    // EC-03: Freeform text under 15 characters
    if (trimmed.length < 15) {
      throw new InvalidVerificationInputError("Claim description must be at least 15 characters to allow meaningful verification.");
    }
  }

  const normalizedInput = normalizeClaimText(trimmed);
  const extracted = extractCandidateClaims(trimmed);
  const claims = normalizedInput.isSatire
    ? [{ text: normalizedInput.canonicalClaim, language: normalizedInput.language }]
    : extracted.claims;
  const cacheMaterial = claims.length > 0 ? claims.map((claim) => claim.text).join("\n") : trimmed;

  // Cache claim-level results for one day so new fact-check reviews can appear promptly.
  const hashKey = generateHashKey(cacheMaterial);
  if (!input.forceRefresh) {
    const cached = await repository.getCache(hashKey);
    if (cached) {
      const id = `chk_${crypto.randomUUID()}`;
      const createdAt = new Date();
      const check: StoredCheck = {
        ...cached, id, createdAt, rawInput: trimmed,
        userId: input.userId ?? null, sessionId: input.sessionId ?? null,
        evidenceItems: cached.evidenceItems.map((item, index) => ({
          ...item, id: `ev_${id}_${index + 1}`, checkId: id, createdAt,
        })),
      };
      await saveCheck(check);
      return {
        check,
        isCached: true,
        platform,
      };
    }
  }

  const providers = createProviders();
  const providerMode: ProviderMode = getAggregateProviderMode(providers);

  // Search every extracted claim separately. A mock response is never treated as evidence.
  const evidenceItems: StoredEvidenceItem[] = [];
  const checkId = `chk_${crypto.randomUUID()}`;
  const claimEvidence = new Map<string, Array<{ stance: "supporting" | "contradicting" | "related"; trustTier: "T1" | "T2" | "T3" | "T4"; publishedAt?: Date }>>();
  const reports = new Map<string, ProviderReport>();
  const providerFailureReasons = new Set<string>();
  let providerFailures = 0;
  const liveProviders = [
    ...(providers.factCheck.name === "fact-check-mock" ? [] : [providers.factCheck]),
    ...(providers.contextProviders ?? []),
  ];
  if (!normalizedInput.isSatire && claims.length > 0) {
    if (providers.factCheck.name === "fact-check-mock") {
      const missing = !getEnv().GOOGLE_FACT_CHECK_API_KEY;
      const message = missing ? "Google API key is missing." : "Google retrieval is disabled by provider mode.";
      reports.set("fact-check-google", { provider: "fact-check-google", status: missing ? "missing_key" : "not_configured", message, count: 0, checkedAt: new Date().toISOString() });
      providerFailureReasons.add(message);
      providerFailures++;
    }
    const outcomes = await Promise.all(claims.flatMap(claim => liveProviders.map(async provider => {
      try { return { claim, provider: provider.name, result: await provider.search({ claim: claim.text, language: claim.language }) }; }
      catch { return { claim, provider: provider.name, result: null }; }
    })));
    const domains = outcomes.flatMap(({ result }) => result?.data.map(hit => hit.sourceDomain) ?? []);
    const sources = await repository.getSourceDomains(domains);
    const sourceTrustCache = new Map(sources.map(source => [source.domain, source]));
    const seenByClaim = new Map<string, Set<string>>();
    for (const { claim, provider, result } of outcomes) {
      const existing = reports.get(provider);
      const failed = !result || result.partial || result.mode === "mock";
      if (failed) {
        providerFailures++;
        providerFailureReasons.add(result?.partialReason ?? provider + " could not be reached.");
      }
      const report: ProviderReport = existing ?? { provider, status: "no_results", message: "No relevant evidence found.", count: 0, checkedAt: new Date().toISOString() };
      reports.set(provider, report);
      if (failed) {
        report.status = result?.status ?? "unavailable";
        report.message = result?.partialReason ?? provider + " could not be reached.";
      }
      if (!result || result.mode === "mock") continue;
      const claimKey = claim.text.toLocaleLowerCase();
      const seen = seenByClaim.get(claimKey) ?? new Set<string>();
      seenByClaim.set(claimKey, seen);
      const scoringEvidence = claimEvidence.get(claimKey) ?? [];
      for (const hit of result.data) {
        if (!isEvidenceRelevant(claim.text, hit.claimText)) continue;
        const publisherKey = hit.sourceDomain.toLocaleLowerCase().replace(/^www./, "");
        const contextOnly = provider === "crossref-context";
        const identity = contextOnly ? hit.url.toLowerCase() : publisherKey;
        if (!publisherKey || seen.has(identity)) continue;
        const source = contextOnly ? undefined : sourceTrustCache.get(publisherKey);
        if (source?.isBlocked || source?.isSatire) continue;
        seen.add(identity);
        const trustTier = source?.trustTier ?? "T4";
        const stance = source ? hit.stance ?? "related" : "related";
        evidenceItems.push({ id: "ev_" + checkId + "_" + (evidenceItems.length + 1), checkId,
          sourceName: hit.sourceName, sourceDomain: publisherKey, url: hit.url, trustTier,
          contentType: hit.contentType, stance, summary: hit.summary, publishedAt: hit.publishedAt,
          providerName: provider, retrievedAt: new Date(), linkStatus: "active", createdAt: new Date() });
        scoringEvidence.push({ stance, trustTier, publishedAt: hit.publishedAt });
        report.count++;
      }
      claimEvidence.set(claimKey, scoringEvidence);
      if (report.count > 0 && (report.status === "no_results" || report.status === "retrieved")) {
        report.status = "retrieved"; report.message = "Relevant sources retrieved.";
      }
    }
  }
  const claimResults = claims.map((claim) => ({
    text: claim.text,
    result: computeCredibilityScore({
      claim: claim.text,
      evidence: claimEvidence.get(claim.text.toLocaleLowerCase()) ?? [],
      isDeveloping: false,
    }),
  }));
  let scoringResult = normalizedInput.isSatire
    ? computeCredibilityScore({ claim: normalizedInput.canonicalClaim, evidence: [], isSatire: true, satireReason: normalizedInput.satireReason })
    : claimResults.length > 1
      ? summarizeClaimResults(claimResults, extracted.omittedCount > 0 || claimResults.some(({ result }) => result.score === 50))
      : claimResults[0]?.result ?? computeCredibilityScore({ claim: trimmed, evidence: [] });

  const providerUnavailable = claims.length > 0 && !normalizedInput.isSatire && liveProviders.length === 0;
  const isPartial = providerUnavailable || providerFailures > 0 || extracted.omittedCount > 0;
  if (providerUnavailable) {
    scoringResult = {
      ...scoringResult,
      score: scoringResult.band === "Unverified / Insufficient Evidence" ? 50 : scoringResult.score,
      band: scoringResult.band === "Unverified / Insufficient Evidence" ? "Unverified / Insufficient Evidence" : scoringResult.band,
      explanation: `${scoringResult.explanation} Live fact-check retrieval is not configured; no live evidence was searched.`,
      isPartial: true,
      partialReason: [...providerFailureReasons].join(" ") || "Live fact-check retrieval is not configured.",
    };
  } else if (providerFailures > 0 || extracted.omittedCount > 0) {
    scoringResult = {
      ...scoringResult,
      explanation: `${scoringResult.explanation} Some claim lookups failed or exceeded the per-submission search limit; treat this result as incomplete.`,
      isPartial: true,
      partialReason: [...providerFailureReasons].join(" ") || "One or more claim lookups did not complete.",
    };
  }

  const checkRecord: StoredCheck = {
    id: checkId,
    userId: input.userId ?? null,
    sessionId: input.sessionId ?? null,
    inputType,
    rawInput: trimmed,
    normalizedClaim: claims.map((claim) => claim.text).join(" | ") || null,
    score: scoringResult.score,
    band: scoringResult.band,
    explanation: scoringResult.explanation,
    scoringVersion: CURRENT_SCORING_VERSION,
    providerMode,
    status: isPartial ? "partial" : "complete",
    partialReason: scoringResult.partialReason,
    retrievalDetails: { providers: [...reports.values()] },
    createdAt: new Date(),
    evidenceItems,
    isSatire: normalizedInput.isSatire,
    isDeveloping: false,
  };

  // Persist check & cache
  await saveCheck(checkRecord);
  if (checkRecord.status === "complete" && scoringResult.band !== "Unverified / Insufficient Evidence" && scoringResult.score !== null) {
    await repository.setCache(hashKey, checkRecord, 1);
  }

  return {
    check: checkRecord,
    isCached: false,
    platform,
  };
}
