/** Bounded retries for transient transport and server failures. */
export async function fetchEvidence(url: URL): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(3500) });
      if (response.status < 500 || attempt >= 2) return response;
    } catch (error) {
      if (attempt >= 2) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 200 * 2 ** attempt));
  }
}
