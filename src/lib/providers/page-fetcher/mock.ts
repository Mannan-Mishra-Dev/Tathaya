import type { PageFetcherProvider } from "./interface";
import type { PageFetchResult, ProviderResult } from "../types";

function detectPlatform(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.includes("youtube.com") || host === "youtu.be") return "youtube";
    if (host.includes("twitter.com") || host === "x.com") return "x";
    if (host.includes("instagram.com")) return "instagram";
    if (host.includes("facebook.com")) return "facebook";
    if (host.includes("whatsapp.com")) return "whatsapp";
    return "web";
  } catch {
    return "unknown";
  }
}

export class MockPageFetcherProvider implements PageFetcherProvider {
  readonly name = "page-fetcher-mock";

  async fetch(url: string): Promise<ProviderResult<PageFetchResult>> {
    const platform = detectPlatform(url);
    return {
      data: { url, platform, blocked: true, blockReason: "unsupported" },
      mode: "mock",
      provider: this.name,
      latencyMs: 0,
    };
  }
}
