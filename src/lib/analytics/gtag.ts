/**
 * Google Analytics 4 (GA4) Telemetry & Event Layer
 * Respects user privacy and only activates when NEXT_PUBLIC_GA_ID is set.
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export const GA_TRACKING_ID = process.env.NEXT_PUBLIC_GA_ID;

export function pageView(url: string) {
  if (typeof window === "undefined" || !window.gtag || !GA_TRACKING_ID) return;
  window.gtag("config", GA_TRACKING_ID, {
    page_path: url,
  });
}

export function trackClaimVerification(params: { mode: "url" | "text"; length: number }) {
  if (typeof window === "undefined" || !window.gtag || !GA_TRACKING_ID) return;
  window.gtag("event", "claim_verification_submit", {
    event_category: "Verification",
    input_mode: params.mode,
    char_length: params.length,
  });
}

export function trackVerificationResult(params: {
  band: string;
  score: number | null;
  isDeveloping?: boolean;
}) {
  if (typeof window === "undefined" || !window.gtag || !GA_TRACKING_ID) return;
  window.gtag("event", "verification_verdict_rendered", {
    event_category: "Verification",
    verdict_band: params.band,
    credibility_score: params.score ?? "unscored",
    is_developing: Boolean(params.isDeveloping),
  });
}

export function trackAuthEvent(params: { method: "login" | "register"; role: string }) {
  if (typeof window === "undefined" || !window.gtag || !GA_TRACKING_ID) return;
  window.gtag("event", params.method === "login" ? "login" : "sign_up", {
    method: "credentials",
    assigned_role: params.role,
  });
}

export function trackContactSubmit(params: { category: string; ticketReference?: string }) {
  if (typeof window === "undefined" || !window.gtag || !GA_TRACKING_ID) return;
  window.gtag("event", "contact_dispute_submit", {
    event_category: "Support",
    ticket_category: params.category,
    ticket_ref: params.ticketReference,
  });
}
