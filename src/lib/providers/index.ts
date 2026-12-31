import { getEnv } from "@/lib/config/env";
import { getConfiguredProviderMode, recordProviderModes, resolveProviderMode } from "@/lib/config/provider-mode";
import { MockEmailProvider } from "./email/mock";
import { CrossrefContextProvider } from "./fact-check/crossref";
import { GoogleFactCheckProvider } from "./fact-check/google-fact-check";
import { MockFactCheckProvider } from "./fact-check/mock";
import { GeminiLlmProvider } from "./llm/gemini";
import { MockLlmProvider } from "./llm/mock";
import { MockNewsSearchProvider } from "./news-search/mock";
import { MockPageFetcherProvider } from "./page-fetcher/mock";
import type { ProviderBundle } from "./types";
import { MockYoutubeProvider } from "./youtube/mock";

function createLiveOrMock<TLive, TMock>(
  hasKey: boolean,
  createLive: () => TLive,
  createMock: () => TMock,
): { instance: TLive | TMock; mode: "live" | "mock" } {
  const mode = resolveProviderMode(hasKey);
  if (mode === "live") {
    try {
      return { instance: createLive(), mode: "live" };
    } catch {
      return { instance: createMock(), mode: "mock" };
    }
  }
  return { instance: createMock(), mode: "mock" };
}

export function createProviders(): ProviderBundle {
  const env = getEnv();

  const llm = createLiveOrMock(
    Boolean(env.GOOGLE_AI_API_KEY),
    () => new GeminiLlmProvider(),
    () => new MockLlmProvider(),
  );

  const factCheck = createLiveOrMock(
    Boolean(env.GOOGLE_FACT_CHECK_API_KEY),
    () => new GoogleFactCheckProvider(),
    () => new MockFactCheckProvider(),
  );

  const newsSearch = { instance: new MockNewsSearchProvider(), mode: "mock" as const };
  const youtube = { instance: new MockYoutubeProvider(), mode: "mock" as const };
  const pageFetcher = { instance: new MockPageFetcherProvider(), mode: "mock" as const };
  const email = { instance: new MockEmailProvider(), mode: "mock" as const };

  const modes = {
    llm: llm.mode,
    factCheck: factCheck.mode,
    newsSearch: newsSearch.mode,
    youtube: youtube.mode,
    pageFetcher: pageFetcher.mode,
    email: email.mode,
  };

  return {
    llm: llm.instance,
    factCheck: factCheck.instance,
    contextProviders: env.CROSSREF_EVIDENCE_ENABLED === "true" && getConfiguredProviderMode() !== "mock" ? [new CrossrefContextProvider()] : [],
    newsSearch: newsSearch.instance,
    youtube: youtube.instance,
    pageFetcher: pageFetcher.instance,
    email: email.instance,
    modes,
  };
}

export function getAggregateProviderMode(bundle: ProviderBundle) {
  return recordProviderModes(bundle.modes);
}

export type { ProviderBundle };
