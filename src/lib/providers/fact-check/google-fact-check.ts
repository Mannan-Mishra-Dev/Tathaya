import { getEnv } from "@/lib/config/env";
import type { FactCheckProvider } from "./interface";
import type { FactCheckQuery, ProviderResult, RawEvidenceHit } from "../types";

export function stanceFromRating(rating: string | undefined): "supporting" | "contradicting" | "related" {
  const value = (rating ?? "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  if (/^(true|correct|accurate|confirmed|verified)$/.test(value)) return "supporting";
  if (/^(false|pants on fire|incorrect|inaccurate|debunked)$/.test(value)) return "contradicting";
  return "related";
}

interface GoogleFactCheckResponse {
  claims?: Array<{
    text?: string;
    claimReview?: Array<{
      publisher?: { name?: string; site?: string };
      url?: string;
      title?: string;
      textualRating?: string;
      reviewDate?: string;
    }>;
  }>;
}

function getSafeReviewUrl(value: string | undefined): URL | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return undefined;
    return url;
  } catch {
    return undefined;
  }
}

function normalizePublisherDomain(site: string | undefined, reviewUrl: URL): string {
  if (!site) return reviewUrl.hostname.toLowerCase().replace(/^www\./, "");
  try {
    const publisherUrl = new URL(site.includes("://") ? site : `https://${site}`);
    return publisherUrl.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return reviewUrl.hostname.toLowerCase().replace(/^www\./, "");
  }
}

export class GoogleFactCheckProvider implements FactCheckProvider {
  readonly name = "fact-check-google";
  private apiKey: string;

  constructor() {
    const key = getEnv().GOOGLE_FACT_CHECK_API_KEY;
    if (!key) throw new Error("GOOGLE_FACT_CHECK_API_KEY is required for live fact-check provider");
    this.apiKey = key;
  }

  async search(query: FactCheckQuery): Promise<ProviderResult<RawEvidenceHit[]>> {
    const start = Date.now();
    const params = new URLSearchParams({
      query: query.claim,
      key: this.apiKey,
      languageCode: query.language ?? "en",
      pageSize: "5",
    });

    const response = await fetch(
      `https://factchecktools.googleapis.com/v1alpha1/claims:search?${params}`,
      { next: { revalidate: 0 }, signal: AbortSignal.timeout(8_000) },
    );

    if (!response.ok) {
      return {
        data: [],
        mode: "live",
        provider: this.name,
        latencyMs: Date.now() - start,
        partial: true,
        partialReason: "Google Fact Check API returned an error",
      };
    }

    const body = (await response.json()) as GoogleFactCheckResponse;
    const hits: RawEvidenceHit[] = [];

    for (const claim of body.claims ?? []) {
      for (const review of claim.claimReview ?? []) {
        const reviewUrl = getSafeReviewUrl(review.url);
        if (!reviewUrl || !claim.text?.trim()) continue;
        const domain = normalizePublisherDomain(review.publisher?.site, reviewUrl);
        const reviewDate = review.reviewDate ? new Date(review.reviewDate) : undefined;

        hits.push({
          claimText: claim.text,
          sourceName: review.publisher?.name ?? domain,
          sourceDomain: domain,
          url: reviewUrl.toString(),
          trustTier: "T3",
          contentType: "article",
          summary: [
            review.textualRating ? `Rating: ${review.textualRating}.` : "Fact-check review.",
            review.title ? `Review: ${review.title}.` : "",
            `Reviewed claim: ${claim.text}`,
          ].filter(Boolean).join(" "),
          stance: stanceFromRating(review.textualRating),
          publishedAt: reviewDate && Number.isFinite(reviewDate.getTime()) ? reviewDate : undefined,
        });
      }
    }

    return {
      data: hits,
      mode: "live",
      provider: this.name,
      latencyMs: Date.now() - start,
    };
  }
}
