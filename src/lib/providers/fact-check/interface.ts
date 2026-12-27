import type { FactCheckQuery, ProviderResult, RawEvidenceHit } from "../types";

export interface FactCheckProvider {
  readonly name: string;
  search(query: FactCheckQuery): Promise<ProviderResult<RawEvidenceHit[]>>;
}
