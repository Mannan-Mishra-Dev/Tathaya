export interface NormalizedClaimResult {
  canonicalClaim: string;
  originalText: string;
  language: "en" | "hi";
  isSatire: boolean;
  satireReason?: string;
  isOpinionOrVague: boolean;
  opinionReason?: string;
  isExtractedFromLongText: boolean;
}

const SATIRE_DOMAINS = [
  "theonion.com",
  "clickhole.com",
  "babylonbee.com",
  "fakingnews.com",
  "satirewire.com",
  "thebeaverton.com",
  "newsthump.com",
  "theburrardstreetjournal.com",
];

const SATIRE_KEYWORDS = [
  "the onion",
  "babylon bee",
  "satire",
  "parody",
  "satirical",
  "humor piece",
  "joke post",
];

export function normalizeClaimText(
  rawInput: string,
  options?: { sourceDomain?: string; isUrl?: boolean }
): NormalizedClaimResult {
  const cleaned = rawInput.trim();

  // Check satire domain first
  if (options?.sourceDomain) {
    const domain = options.sourceDomain.toLowerCase().replace(/^www\./, "");
    if (SATIRE_DOMAINS.some((s) => domain.includes(s))) {
      return {
        canonicalClaim: cleaned,
        originalText: rawInput,
        language: "en",
        isSatire: true,
        satireReason: `Published by known satirical outlet (${domain})`,
        isOpinionOrVague: false,
        isExtractedFromLongText: false,
      };
    }
  }

  // Check satire keywords in text
  const lower = cleaned.toLowerCase();
  for (const kw of SATIRE_KEYWORDS) {
    if (lower.startsWith(kw) || lower.includes(`[${kw}]`) || lower.includes(`(${kw})`)) {
      return {
        canonicalClaim: cleaned,
        originalText: rawInput,
        language: "en",
        isSatire: true,
        satireReason: `Identified satire marker: "${kw}"`,
        isOpinionOrVague: false,
        isExtractedFromLongText: false,
      };
    }
  }

  // Detect Hindi language scripts (Devanagari unicode range \u0900-\u097F)
  const isHindi = /[\u0900-\u097F]/.test(cleaned);

  // Strip hashtags, repeated punctuation, clickbait prefix
  let normalized = cleaned
    .replace(/#\w+/g, "") // remove #hashtags
    .replace(/[💥🔥🚨⚡⚠️❗]+|[\u{1F300}-\u{1FAFF}]/gu, "") // remove sensationalist emoji
    .replace(/^(breaking news|breaking|exclusive|viral video|watch now|unbelievable):?\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();

  // If input is very long (EC-06: multiple paragraphs), pick the most prominent central claim sentence
  let isExtractedFromLongText = false;
  if (normalized.length > 300) {
    const sentences = normalized.split(/(?<=[.?!])\s+/).filter((s) => s.length > 20);
    if (sentences.length > 1) {
      // Pick first substantive assertion sentence
      normalized = sentences[0].trim();
      isExtractedFromLongText = true;
    }
  }

  // Check if text is purely an opinion or a question (EC-06)
  const isQuestion = normalized.endsWith("?") || /^(why|is it true that|can someone tell me if|what if)\b/i.test(normalized);
  const isOpinion = /^(i think|in my opinion|i believe|personally feel|imo|imho)\b/i.test(normalized);

  return {
    canonicalClaim: normalized.length > 0 ? normalized : cleaned,
    originalText: rawInput,
    language: isHindi ? "hi" : "en",
    isSatire: false,
    isOpinionOrVague: isQuestion || isOpinion,
    opinionReason: isQuestion
      ? "Input framed as a question rather than a verifiable statement of fact."
      : isOpinion
      ? "Input framed as personal opinion rather than a factual claim."
      : undefined,
    isExtractedFromLongText,
  };
}
