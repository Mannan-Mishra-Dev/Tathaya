import type { EvidenceStance, TrustTier } from "@prisma/client";
import type { ScoreBand } from "@/types";

export interface EvidenceScoringInput {
  stance: EvidenceStance;
  trustTier: TrustTier;
  confidence?: number;
  publishedAt?: Date | null;
}

export interface ScoringResult {
  score: number | null;
  band: ScoreBand;
  verdictLabel: string;
  explanation: string;
  scoringVersion: string;
  isDeveloping: boolean;
  isPartial: boolean;
  partialReason?: string;
  breakdown: {
    supportingWeight: number;
    contradictingWeight: number;
    totalEvidenceCount: number;
    supportingCount: number;
    contradictingCount: number;
    relatedCount: number;
  };
}

const TIER_WEIGHTS: Record<TrustTier, number> = {
  T1: 1.0,  // IFCN fact-checkers, official records
  T2: 0.75, // Global & national news wires
  T3: 0.45, // Regional outlets, specialized bodies
  T4: 0.15, // Unvetted blogs
};

export const CURRENT_SCORING_VERSION = "1.0.0";

export function computeCredibilityScore(params: {
  claim: string;
  evidence: EvidenceScoringInput[];
  isSatire?: boolean;
  satireReason?: string;
  isPartial?: boolean;
  partialReason?: string;
  isDeveloping?: boolean;
}): ScoringResult {
  const { claim, evidence, isSatire, satireReason, isPartial = false, partialReason, isDeveloping = false } = params;

  // EC-10: Satire / Opinion — Not Scored
  if (isSatire) {
    return {
      score: null,
      band: "Satire / Opinion — Not Scored",
      verdictLabel: "Satire / Opinion — Not a Factual Claim",
      explanation:
        satireReason ||
        "This claim originates from a satirical publication or parody account. It is not intended as factual news, so no genuine/fabricated score is assigned.",
      scoringVersion: CURRENT_SCORING_VERSION,
      isDeveloping: false,
      isPartial: false,
      breakdown: {
        supportingWeight: 0,
        contradictingWeight: 0,
        totalEvidenceCount: evidence.length,
        supportingCount: 0,
        contradictingCount: 0,
        relatedCount: evidence.length,
      },
    };
  }

  const supportingItems = evidence.filter((e) => e.stance === "supporting");
  const contradictingItems = evidence.filter((e) => e.stance === "contradicting");
  const relatedItems = evidence.filter((e) => e.stance === "related");

  let supportingWeight = 0;
  for (const item of supportingItems) {
    const tierWeight = TIER_WEIGHTS[item.trustTier] || 0.3;
    const confidence = item.confidence ?? 0.8;
    supportingWeight += tierWeight * confidence;
  }

  let contradictingWeight = 0;
  for (const item of contradictingItems) {
    const tierWeight = TIER_WEIGHTS[item.trustTier] || 0.3;
    const confidence = item.confidence ?? 0.8;
    contradictingWeight += tierWeight * confidence;
  }

  const totalWeight = supportingWeight + contradictingWeight;
  const breakdown = {
    supportingWeight: Math.round(supportingWeight * 100) / 100,
    contradictingWeight: Math.round(contradictingWeight * 100) / 100,
    totalEvidenceCount: evidence.length,
    supportingCount: supportingItems.length,
    contradictingCount: contradictingItems.length,
    relatedCount: relatedItems.length,
  };

  // EC-08: Thin or no evidence
  if (totalWeight < 0.35 || evidence.length === 0) {
    return {
      score: 50,
      band: "Unverified / Insufficient Evidence",
      verdictLabel: "Unverified — Insufficient Evidence",
      explanation:
        "No independent trusted fact-checkers or established news wires have published verification on this claim yet. It remains unconfirmed.",
      scoringVersion: CURRENT_SCORING_VERSION,
      isDeveloping: true,
      isPartial,
      partialReason,
      breakdown,
    };
  }

  // EC-09: Sources split roughly evenly
  const weightDiff = Math.abs(supportingWeight - contradictingWeight);
  const ratio = totalWeight > 0 ? weightDiff / totalWeight : 1;
  if (supportingItems.length > 0 && contradictingItems.length > 0 && ratio < 0.18) {
    return {
      score: 50,
      band: "Unverified / Insufficient Evidence",
      verdictLabel: "Sources Disagree — Evidence Is Mixed",
      explanation: `Sources disagree on this claim. ${supportingItems.length} source(s) corroborate aspects of the assertion, while ${contradictingItems.length} source(s) report contradictory evidence or denials.`,
      scoringVersion: CURRENT_SCORING_VERSION,
      isDeveloping,
      isPartial,
      partialReason,
      breakdown,
    };
  }

  // EC-11: Partially true (mixed evidence with a lean)
  if (supportingItems.length > 0 && contradictingItems.length > 0) {
    const netLean = (supportingWeight - contradictingWeight) / totalWeight; // between -1 and 1
    const rawScore = Math.round(50 + netLean * 25); // constrained in 40–65 range
    const clampedScore = Math.max(35, Math.min(65, rawScore));

    let band: ScoreBand;
    let label: string;
    if (clampedScore >= 55) {
      band = "Leans Genuine — Some Uncertainty";
      label = "Partially True — Core Fact Corroborated with Exaggeration";
    } else if (clampedScore <= 44) {
      band = "Leans Fabricated — Some Uncertainty";
      label = "Partially True — Significant Distortions Present";
    } else {
      band = "Unverified / Insufficient Evidence";
      label = "Partially True — Conflicting Interpretations";
    }

    return {
      score: clampedScore,
      band,
      verdictLabel: label,
      explanation: `Reporting reveals this claim contains mixed truths: elements of the event occurred, but key context or details have been exaggerated or mischaracterized.`,
      scoringVersion: CURRENT_SCORING_VERSION,
      isDeveloping,
      isPartial,
      partialReason,
      breakdown,
    };
  }

  // Pure Supporting or Contradicting
  let finalScore: number;
  if (supportingWeight > contradictingWeight) {
    // Lean genuine
    const confidenceFactor = Math.min(1.0, supportingWeight / 2.0);
    finalScore = Math.round(60 + confidenceFactor * 36); // 60 to 96
  } else {
    // Lean fabricated
    const confidenceFactor = Math.min(1.0, contradictingWeight / 2.0);
    finalScore = Math.round(40 - confidenceFactor * 35); // 5 to 40
  }

  finalScore = Math.max(0, Math.min(100, finalScore));

  // Determine qualitative band per PRD §6
  let band: ScoreBand;
  let verdictLabel: string;
  let explanation: string;

  if (finalScore >= 80) {
    band = "Likely Genuine";
    verdictLabel = "Likely Genuine";
    explanation = `High-trust sources and official corroborations confirm the accuracy of this claim with consistent reporting.`;
  } else if (finalScore >= 55) {
    band = "Leans Genuine — Some Uncertainty";
    verdictLabel = "Leans Genuine";
    explanation = `Credible sources corroborate the premise of this claim, though secondary details or ongoing updates remain active.`;
  } else if (finalScore >= 45) {
    band = "Unverified / Insufficient Evidence";
    verdictLabel = "Unverified / Insufficient Evidence";
    explanation = `Available reporting is inconclusive or insufficient to definitively verify this claim.`;
  } else if (finalScore >= 21) {
    band = "Leans Fabricated — Some Uncertainty";
    verdictLabel = "Leans Fabricated";
    explanation = `Multiple accredited news outlets and fact-checkers question or disprove the veracity of this assertion.`;
  } else {
    band = "Likely Fabricated";
    verdictLabel = "Likely Fabricated";
    explanation = `Independent fact-checkers and primary records have systematically debunked this claim as false or fabricated.`;
  }

  return {
    score: finalScore,
    band,
    verdictLabel,
    explanation,
    scoringVersion: CURRENT_SCORING_VERSION,
    isDeveloping,
    isPartial,
    partialReason,
    breakdown,
  };
}
