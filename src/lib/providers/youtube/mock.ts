import type { YoutubeProvider } from "./interface";
import type { ProviderResult, RawEvidenceHit } from "../types";
import type { YoutubeSearchQuery } from "./interface";

export class MockYoutubeProvider implements YoutubeProvider {
  readonly name = "youtube-mock";

  async search(_query: YoutubeSearchQuery): Promise<ProviderResult<RawEvidenceHit[]>> {
    void _query;
    const data: RawEvidenceHit[] = [
      {
        sourceName: "YouTube � Fact-check explainer",
        sourceDomain: "youtube.com",
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        trustTier: "T3",
        contentType: "video",
        summary: "Independent creator walks through why the claim lacks primary sources.",
        publishedAt: new Date("2024-05-01"),
      },
    ];
    return { data, mode: "mock", provider: this.name, latencyMs: 52 };
  }
}
