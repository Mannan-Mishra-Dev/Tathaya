import type { ProviderResult, RawEvidenceHit } from "../types";

export interface YoutubeSearchQuery {
  claim: string;
  maxResults?: number;
}

export interface YoutubeProvider {
  readonly name: string;
  search(query: YoutubeSearchQuery): Promise<ProviderResult<RawEvidenceHit[]>>;
}
