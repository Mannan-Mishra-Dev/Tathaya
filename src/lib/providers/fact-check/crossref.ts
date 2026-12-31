import { z } from "zod";
import type { FactCheckProvider } from "./interface";
import type { FactCheckQuery, ProviderResult, RawEvidenceHit } from "../types";
import { fetchEvidence } from "./http";

const responseSchema = z.object({ message: z.object({ items: z.array(z.object({
  DOI: z.string(), title: z.array(z.string()).optional(), publisher: z.string().optional(),
  published: z.object({ "date-parts": z.array(z.array(z.number())).optional() }).optional(),
})) }) });
const stopWords = new Set(["the", "and", "for", "that", "with", "from", "this", "are", "was", "were", "has", "have", "not", "into", "their"]);
function words(text: string): Set<string> {
  return new Set((text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(w => w.length > 2 && !stopWords.has(w)));
}
export function relatedTitle(claim: string, title: string): boolean {
  const query = words(claim), source = words(title);
  const overlap = [...query].filter(w => source.has(w)).length;
  return overlap >= 2 && overlap / Math.max(1, query.size) >= 0.4;
}
/** Bibliographic discovery only. A matching title never establishes a verdict. */
export class CrossrefContextProvider implements FactCheckProvider {
  readonly name = "crossref-context";
  async search(query: FactCheckQuery): Promise<ProviderResult<RawEvidenceHit[]>> {
    const start = Date.now();
    const base = () => ({ mode: "live" as const, provider: this.name, latencyMs: Date.now() - start });
    const url = new URL("https://api.crossref.org/works");
    url.search = new URLSearchParams({ "query.bibliographic": query.claim, filter: "type:journal-article", rows: "5" }).toString();
    try {
      const response = await fetchEvidence(url);
      if (!response.ok) return { ...base(), data: [], partial: true, status: "unavailable", partialReason: "Crossref returned HTTP " + response.status + "." };
      const parsed = responseSchema.safeParse(await response.json());
      if (!parsed.success) return { ...base(), data: [], partial: true, status: "invalid_response", partialReason: "Crossref returned an invalid response." };
      const seen = new Set<string>();
      const hits: RawEvidenceHit[] = [];
      for (const item of parsed.data.message.items) {
        const title = item.title?.[0];
        if (!title || !relatedTitle(query.claim, title) || !/^10\.\d{4,9}\/[^\s]+$/i.test(item.DOI)) continue;
        const doi = item.DOI.toLowerCase();
        if (seen.has(doi)) continue;
        seen.add(doi);
        const year = item.published?.["date-parts"]?.[0]?.[0];
        const parts = item.published?.["date-parts"]?.[0];
        const month = parts?.[1], day = parts?.[2];
        const candidate = year && month && day ? new Date(Date.UTC(year, month - 1, day)) : undefined;
        const publishedAt = candidate && candidate.getUTCFullYear() === year && candidate.getUTCMonth() === month! - 1 && candidate.getUTCDate() === day ? candidate : undefined;
        hits.push({ claimText: query.claim, sourceName: item.publisher ?? "Crossref indexed article",
          sourceDomain: "doi.org", url: "https://doi.org/" + encodeURI(item.DOI),
          trustTier: "T4", contentType: "article", stance: "related", publishedAt,
          summary: "Bibliographic match: " + title + ". Metadata only; the article has not been assessed for this claim."
        });
      }
      return { ...base(), data: hits, status: hits.length ? "retrieved" : "no_results" };
    } catch {
      return { ...base(), data: [], partial: true, status: "unavailable", partialReason: "Crossref could not be reached or parsed." };
    }
  }
}
