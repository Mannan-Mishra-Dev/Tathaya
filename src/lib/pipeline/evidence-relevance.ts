/** Accept only identical assertions. Paraphrases need semantic review. */
function normalizeAssertion(text: string): string {
  return text.normalize("NFKC").toLocaleLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.$/, "");
}

export function isEvidenceRelevant(queryClaim: string, reviewedClaim: string | undefined): boolean {
  if (!reviewedClaim?.trim()) return false;
  const query = normalizeAssertion(queryClaim);
  return query.length > 0 && query === normalizeAssertion(reviewedClaim);
}
