import type { FactCheckProvider } from "./interface";
import type { FactCheckQuery, ProviderResult, RawEvidenceHit } from "../types";

const MOCK_HITS: RawEvidenceHit[] = [
  {
    sourceName: "Snopes",
    sourceDomain: "snopes.com",
    url: "https://www.snopes.com/fact-check/mock-claim/",
    trustTier: "T1",
    contentType: "article",
    summary: "Fact-checkers found no credible evidence supporting this viral claim.",
    publishedAt: new Date("2024-06-15"),
  },
  {
    sourceName: "Alt News",
    sourceDomain: "altnews.in",
    url: "https://www.altnews.in/mock-fact-check/",
    trustTier: "T1",
    contentType: "article",
    summary: "The circulated message misquotes an old interview and omits context.",
    publishedAt: new Date("2024-08-02"),
  },
  {
    sourceName: "Reuters",
    sourceDomain: "reuters.com",
    url: "https://www.reuters.com/world/mock-story/",
    trustTier: "T2",
    contentType: "article",
    summary: "Official sources declined to confirm the claim; investigation ongoing.",
    publishedAt: new Date("2024-09-10"),
  },
];

export class MockFactCheckProvider implements FactCheckProvider {
  readonly name = "fact-check-mock";

  async search(_query: FactCheckQuery): Promise<ProviderResult<RawEvidenceHit[]>> {
    return {
      data: MOCK_HITS,
      mode: "mock",
      provider: this.name,
      latencyMs: 45,
    };
  }
}
