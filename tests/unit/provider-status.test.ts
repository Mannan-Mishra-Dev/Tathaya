import { afterEach, describe, expect, it, vi } from "vitest";
import { GoogleFactCheckProvider } from "@/lib/providers/fact-check/google-fact-check";
import { CrossrefContextProvider, relatedTitle } from "@/lib/providers/fact-check/crossref";

vi.mock("@/lib/config/env", () => ({ getEnv: () => ({ GOOGLE_FACT_CHECK_API_KEY: "fixture" }) }));
afterEach(() => vi.unstubAllGlobals());

describe("Google provider responses, mocked", () => {
  it.each([
    [400, "API_KEY_INVALID", "invalid_key"],
    [403, "SERVICE_DISABLED", "disabled"],
    [403, "PERMISSION_DENIED", "disabled"],
    [429, "RESOURCE_EXHAUSTED", "quota_exceeded"],
  ])("reports HTTP %i %s", async (status, reason, expected) => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ error: { details: [{ reason }] } }, { status }));
    vi.stubGlobal("fetch", fetch);
    const result = await new GoogleFactCheckProvider().search({ claim: "An example claim." });
    expect(result.status).toBe(expected);
    expect(result.data).toEqual([]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("retries transient failures and parses a later response", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(Response.json({ claims: [] }));
    vi.stubGlobal("fetch", fetch);
    expect((await new GoogleFactCheckProvider().search({ claim: "An example claim." })).status).toBe("no_results");
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("reports malformed JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{")));
    expect((await new GoogleFactCheckProvider().search({ claim: "An example claim." })).status).toBe("invalid_response");
  });
});

describe("Crossref context, mocked", () => {
  it("only returns related metadata and never a verdict stance", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ message: { items: [
      { DOI: "10.1234/example", title: ["DNA double helix structure"], publisher: "Example", published: { "date-parts": [[1953]] } },
      { DOI: "10.1234/other", title: ["Unrelated ocean temperatures"] },
    ] } })));
    const result = await new CrossrefContextProvider().search({ claim: "DNA double helix structure" });
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toMatchObject({ stance: "related", url: "https://doi.org/10.1234/example" });
    expect(result.data[0].publishedAt).toBeUndefined();
    expect(relatedTitle("DNA double helix structure", "Ocean temperatures")).toBe(false);
  });
});
