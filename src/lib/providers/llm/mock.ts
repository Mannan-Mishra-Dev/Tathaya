import type { LlmProvider } from "./interface";
import type {
  ClassifiedEvidence,
  LlmClassifyInput,
  LlmExplainInput,
  LlmNormalizeInput,
  NormalizedClaim,
  ProviderResult,
} from "../types";

function wrap<T>(provider: string, data: T): ProviderResult<T> {
  return { data, mode: "mock", provider, latencyMs: 12 };
}

export class MockLlmProvider implements LlmProvider {
  readonly name = "llm-mock";

  async normalizeClaim(input: LlmNormalizeInput): Promise<ProviderResult<NormalizedClaim>> {
    const text = input.rawText.trim().replace(/\s+/g, " ");
    return wrap(this.name, {
      text: text.length > 280 ? `${text.slice(0, 277)}�` : text,
      language: "en",
      isSatireOrOpinion: /onion|satire|parody/i.test(text),
      satireReason: /onion|satire|parody/i.test(text) ? "Detected satire keywords" : undefined,
    });
  }

  async classifyEvidence(input: LlmClassifyInput): Promise<ProviderResult<ClassifiedEvidence[]>> {
    const classified: ClassifiedEvidence[] = input.evidence.map((item) => ({
      ...item,
      stance: "related",
      confidence: 0,
    }));
    return wrap(this.name, classified);
  }

  async explainVerdict(_input: LlmExplainInput): Promise<ProviderResult<string>> {
    void _input;
    return wrap(
      this.name,
      `Mock mode did not generate an evidence-based explanation. No live fact-check was performed.`,
    );
  }
}
