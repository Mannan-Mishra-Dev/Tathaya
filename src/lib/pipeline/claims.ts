import { normalizeClaimText } from "./normalizer";

export interface ExtractedClaim {
  text: string;
  language: "en" | "hi";
}

const MAX_CLAIMS_PER_SUBMISSION = 5;
const MAX_CLAIM_LENGTH = 600;

function splitSentences(text: string): string[] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "sentence" });
  return text
    .replace(/\b(Dr|Mr|Mrs|Ms|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e)\./gi, "$1\uE000")
    .split(/\n+/)
    .flatMap((line) => Array.from(segmenter.segment(line), (part) => part.segment.replace(/\uE000/g, ".")));
}

/**
 * Conservative sentence-level candidate extraction. This intentionally does
 * not infer facts or rewrite clauses; it returns bounded, verbatim statements
 * for independent lookup and leaves non-assertions unverified.
 */
export function extractCandidateClaims(rawText: string): {
  claims: ExtractedClaim[];
  omittedCount: number;
} {
  const segments = splitSentences(rawText.replace(/\r\n?/g, "\n"))
    .map((part) => part.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter((part) => part.length >= 15);
  const tooLongCount = segments.filter((part) => part.length > MAX_CLAIM_LENGTH).length;
  const candidates = segments.filter((part) => part.length <= MAX_CLAIM_LENGTH);

  const claims: ExtractedClaim[] = [];
  const seen = new Set<string>();

  for (const candidate of candidates) {
    const normalized = normalizeClaimText(candidate);
    if (normalized.isSatire || normalized.isOpinionOrVague) continue;

    const key = normalized.canonicalClaim.toLocaleLowerCase().replace(/\s+/g, " ");
    if (!key || seen.has(key)) continue;
    seen.add(key);
    claims.push({ text: normalized.canonicalClaim, language: normalized.language });
  }

  return {
    claims: claims.slice(0, MAX_CLAIMS_PER_SUBMISSION),
    omittedCount: tooLongCount + Math.max(0, claims.length - MAX_CLAIMS_PER_SUBMISSION),
  };
}

