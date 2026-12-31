import type { FactCheckProvider } from "./interface";
import type { FactCheckQuery, ProviderResult, RawEvidenceHit } from "../types";

export class MockFactCheckProvider implements FactCheckProvider {
  readonly name = "fact-check-mock";

  async search(_query: FactCheckQuery): Promise<ProviderResult<RawEvidenceHit[]>> {
    void _query;
    return {
      // A mock provider must never present invented records as real evidence.
      data: [],
      mode: "mock",
      provider: this.name,
      latencyMs: 45,
    };
  }
}
