import type {
  ClassifiedEvidence,
  LlmClassifyInput,
  LlmExplainInput,
  LlmNormalizeInput,
  NormalizedClaim,
  ProviderResult,
  RawEvidenceHit,
} from "../types";

export interface LlmProvider {
  readonly name: string;
  normalizeClaim(input: LlmNormalizeInput): Promise<ProviderResult<NormalizedClaim>>;
  classifyEvidence(input: LlmClassifyInput): Promise<ProviderResult<ClassifiedEvidence[]>>;
  explainVerdict(input: LlmExplainInput): Promise<ProviderResult<string>>;
}

export type { RawEvidenceHit };
