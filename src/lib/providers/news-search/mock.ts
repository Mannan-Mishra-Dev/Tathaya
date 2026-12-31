import type { NewsSearchProvider } from "./interface";
import type { ProviderResult, RawEvidenceHit } from "../types";
import type { NewsSearchQuery } from "./interface";

export class MockNewsSearchProvider implements NewsSearchProvider {
  readonly name = "news-search-mock";

  async search(_query: NewsSearchQuery): Promise<ProviderResult<RawEvidenceHit[]>> {
    void _query;
    return { data: [], mode: "mock", provider: this.name, latencyMs: 0 };
  }
}
