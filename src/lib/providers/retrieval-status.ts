export type RetrievalState = "retrieved" | "no_results" | "missing_key" | "invalid_key" | "disabled" | "quota_exceeded" | "unavailable" | "invalid_response" | "not_configured";
export interface ProviderReport { provider: string; status: RetrievalState; message: string; count: number; checkedAt: string; }
export interface RetrievalDetails { providers: ProviderReport[]; }
