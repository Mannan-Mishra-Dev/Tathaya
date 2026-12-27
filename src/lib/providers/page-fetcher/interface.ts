import type { PageFetchResult, ProviderResult } from "../types";

export interface PageFetcherProvider {
  readonly name: string;
  fetch(url: string): Promise<ProviderResult<PageFetchResult>>;
}
