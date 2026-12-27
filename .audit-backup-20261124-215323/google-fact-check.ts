import { getEnv } from "@/lib/config/env";
import type { FactCheckProvider } from "./interface";
import type { FactCheckQuery, ProviderResult, RawEvidenceHit } from "../types";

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
    });

    const response = await fetch(
      `https://factchecktools.googleapis.com/v1alpha1/claims:search?${params}`,
      { next: { revalidate: 0 } },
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
        const domain = review.publisher?.site
          ? new URL(`https://${review.publisher.site.replace(/^https?:\/\//, "")}`).hostname.replace(
              /^www\./,
              "",
            )
          : "unknown";

        hits.push({
          sourceName: review.publisher?.name ?? domain,
          sourceDomain: domain,
          url: review.url ?? "",
          trustTier: "T1",
          contentType: "article",
          summary: review.textualRating ?? review.title ?? "Fact-check review",
          publishedAt: review.reviewDate ? new Date(review.reviewDate) : undefined,
        });
      }
    }

    return {
      data: hits.filter((h) => h.url),
      mode: "live",
      provider: this.name,
      latencyMs: Date.now() - start,
    };
  }
}
