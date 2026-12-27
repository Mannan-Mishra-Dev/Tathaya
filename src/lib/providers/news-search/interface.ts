import type { ProviderResult, RawEvidenceHit } from "../types";

export interface NewsSearchQuery {
  claim: string;
  maxResults?: number;
}

export interface NewsSearchProvider {
  readonly name: string;
  search(query: NewsSearchQuery): Promise<ProviderResult<RawEvidenceHit[]>>;
}
