import type { EvidenceContentType, EvidenceStance, TrustTier } from "@prisma/client";
import type { ResolvedProviderMode } from "@/lib/config/provider-mode";

export interface ProviderResult<T> {
  data: T;
  mode: ResolvedProviderMode;
  provider: string;
  latencyMs: number;
  partial?: boolean;
  partialReason?: string;
  status?: import("./retrieval-status").RetrievalState;
}

export interface NormalizedClaim {
  text: string;
  language: string;
  isSatireOrOpinion: boolean;
  satireReason?: string;
}

export interface RawEvidenceHit {
  claimText?: string;
  sourceName: string;
  sourceDomain: string;
  url: string;
  trustTier: TrustTier;
  contentType: EvidenceContentType;
  summary: string;
  publishedAt?: Date;
  stance?: EvidenceStance;
}

export interface ClassifiedEvidence extends RawEvidenceHit {
  stance: EvidenceStance;
  confidence: number;
}

export interface PageFetchResult {
  url: string;
  platform: string;
  title?: string;
  snippet?: string;
  blocked: boolean;
  blockReason?: "login_walled" | "private" | "deleted" | "blocked" | "unsupported";
}

export interface FactCheckQuery {
  claim: string;
  language?: string;
}

export interface LlmNormalizeInput {
  rawText: string;
  sourceUrl?: string;
}

export interface LlmClassifyInput {
  claim: string;
  evidence: RawEvidenceHit[];
}

export interface LlmExplainInput {
  claim: string;
  score: number;
  band: string;
  supporting: ClassifiedEvidence[];
  contradicting: ClassifiedEvidence[];
  related: ClassifiedEvidence[];
}

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface ProviderBundle {
  llm: import("./llm/interface").LlmProvider;
  factCheck: import("./fact-check/interface").FactCheckProvider;
  contextProviders?: import("./fact-check/interface").FactCheckProvider[];
  newsSearch: import("./news-search/interface").NewsSearchProvider;
  youtube: import("./youtube/interface").YoutubeProvider;
  pageFetcher: import("./page-fetcher/interface").PageFetcherProvider;
  email: import("./email/interface").EmailProvider;
  modes: Record<string, ResolvedProviderMode>;
}
