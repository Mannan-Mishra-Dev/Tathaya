import { z } from "zod";
import { getEnv } from "@/lib/config/env";
import type { FactCheckProvider } from "./interface";
import type { FactCheckQuery, ProviderResult, RawEvidenceHit } from "../types";
import type { RetrievalState } from "../retrieval-status";
import { fetchEvidence } from "./http";

export function stanceFromRating(rating: string | undefined): "supporting" | "contradicting" | "related" {
  const value = (rating ?? "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  if (/^(true|correct|accurate|confirmed|verified)$/.test(value)) return "supporting";
  if (/^(false|pants on fire|incorrect|inaccurate|debunked)$/.test(value)) return "contradicting";
  return "related";
}
const reviewSchema = z.object({
  publisher: z.object({ name: z.string().optional(), site: z.string().optional() }).optional(),
  url: z.string().optional(), title: z.string().optional(),
  textualRating: z.string().optional(), reviewDate: z.string().optional(),
});
const responseSchema = z.object({
  claims: z.array(z.object({ text: z.string().optional(), claimReview: z.array(reviewSchema).optional() })).optional(),
});
function reviewUrl(value: string | undefined): URL | undefined {
  try {
    const url = new URL(value ?? "");
    return url.protocol === "https:" && !url.username && !url.password ? url : undefined;
  } catch { return undefined; }
}
function publisherDomain(site: string | undefined, url: URL): string {
  try {
    const publisher = site ? new URL(site.includes("://") ? site : "https://" + site) : url;
    return publisher.hostname.toLowerCase().replace(/^www\./, "");
  } catch { return url.hostname.toLowerCase().replace(/^www\./, ""); }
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
    const failure = (status: RetrievalState, reason: string): ProviderResult<RawEvidenceHit[]> => ({
      data: [], mode: "live", provider: this.name, latencyMs: Date.now() - start,
      status, partial: true, partialReason: reason,
    });
    const url = new URL("https://factchecktools.googleapis.com/v1alpha1/claims:search");
    url.search = new URLSearchParams({
      query: query.claim, key: this.apiKey, languageCode: query.language ?? "en", pageSize: "5",
    }).toString();
    let response: Response;
    try { response = await fetchEvidence(url); }
    catch (error) {
      const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
      return failure("unavailable", timedOut ? "Google fact-check service timed out." : "Google fact-check service could not be reached.");
    }
    if (!response.ok) {
      let reasons = "";
      try {
        const body = await response.json() as { error?: { status?: string; details?: Array<{ reason?: string }>; errors?: Array<{ reason?: string }> } };
        reasons = [body.error?.status, ...(body.error?.details ?? []).map(x => x.reason), ...(body.error?.errors ?? []).map(x => x.reason)].join(" ").toLowerCase();
      } catch { /* HTTP status remains available */ }
      if (/api_key_invalid|keyinvalid|invalid_api_key/.test(reasons) || response.status === 401)
        return failure("invalid_key", "Google API key is invalid.");
      if (response.status === 429 || /resource_exhausted|quota|ratelimitexceeded|dailylimitexceeded/.test(reasons))
        return failure("quota_exceeded", "Google fact-check quota or rate limit exceeded.");
      if (response.status === 403 || /service_disabled|accessnotconfigured|permission_denied/.test(reasons))
        return failure("disabled", "Google Fact Check Tools API is disabled or access is denied.");
      return failure("unavailable", "Google fact-check service returned HTTP " + response.status + ".");
    }
    let parsed: ReturnType<typeof responseSchema.safeParse>;
    try { parsed = responseSchema.safeParse(await response.json()); }
    catch { return failure("invalid_response", "Google fact-check service returned an invalid response."); }
    if (!parsed.success) return failure("invalid_response", "Google fact-check service returned an invalid response.");
    const hits: RawEvidenceHit[] = [];
    for (const claim of parsed.data.claims ?? []) {
      for (const review of claim.claimReview ?? []) {
        const url = reviewUrl(review.url);
        if (!url || !claim.text?.trim()) continue;
        const domain = publisherDomain(review.publisher?.site, url);
        const date = review.reviewDate ? new Date(review.reviewDate) : undefined;
        hits.push({
          claimText: claim.text, sourceName: review.publisher?.name ?? domain, sourceDomain: domain,
          url: url.toString(), trustTier: "T3", contentType: "article",
          summary: [
            review.textualRating ? "Publisher rating: " + review.textualRating + "." : "Fact-check review.",
            review.title ? "Review: " + review.title + "." : "", "Reviewed claim: " + claim.text,
          ].filter(Boolean).join(" "),
          stance: stanceFromRating(review.textualRating),
          publishedAt: date && Number.isFinite(date.getTime()) ? date : undefined,
        });
      }
    }
    return { data: hits, mode: "live", provider: this.name, latencyMs: Date.now() - start,
      status: hits.length ? "retrieved" : "no_results" };
  }
}
