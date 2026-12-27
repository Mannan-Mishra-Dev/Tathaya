"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Cookie, Shield, Check, X, Settings2 } from "lucide-react";

export interface CookiePreferences {
  essential: true; // Always true
  analytics: boolean;
  timestamp: string;
}

const STORAGE_KEY = "tathya_cookie_consent_v1";

export function getCookieConsent(): CookiePreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    const consent = getCookieConsent();
    if (!consent) {
      // Small timeout for smooth entry
      const timer = setTimeout(() => setIsVisible(true), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  function savePreferences(analytics: boolean) {
    const prefs: CookiePreferences = {
      essential: true,
      analytics,
      timestamp: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      window.dispatchEvent(new Event("tathya_consent_updated"));
    } catch {
      //
    }
    setIsVisible(false);
  }

  if (!isVisible) return null;

  return (
    <aside
      aria-label="Cookie consent banner"
      className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 rounded-xl border border-border bg-card p-5 shadow-2xl space-y-4 animate-in slide-in-from-bottom duration-300"
    >
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-primary/10 p-2 text-primary shrink-0">
          <Cookie className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-foreground">
            Privacy &amp; Cookie Preferences
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Tathya uses strictly necessary cookies for session authentication and rate limiting. We request your permission before enabling non-essential telemetry.
          </p>
        </div>
      </div>

      {showCustomize && (
        <div className="rounded-lg border border-border/80 bg-muted/30 p-3 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-foreground">Essential Cookies</p>
              <p className="text-[11px] text-muted-foreground">Session token, rate limit tracking, CSRF defence</p>
            </div>
            <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-mono font-medium text-primary">
              Always Active
            </span>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border/60">
            <div>
              <p className="font-semibold text-foreground">Telemetry &amp; Analytics</p>
              <p className="text-[11px] text-muted-foreground">Anonymous aggregate verification volume (GA4)</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={analyticsEnabled}
                onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-8 h-4 bg-muted peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 border-t border-border/60">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCustomize((prev) => !prev)}
            className="text-[11px] text-muted-foreground hover:text-foreground underline flex items-center gap-1 font-medium transition-colors"
          >
            <Settings2 className="h-3 w-3" />
            <span>{showCustomize ? "Hide Details" : "Customize"}</span>
          </button>
          <span className="text-muted-foreground">•</span>
          <Link
            href="/privacy#cookies"
            className="text-[11px] text-muted-foreground hover:text-foreground underline transition-colors"
          >
            Cookie Policy
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => savePreferences(false)}
            className="flex-1 sm:flex-initial rounded-md border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
          >
            Reject Non-Essential
          </button>
          <button
            type="button"
            onClick={() => savePreferences(showCustomize ? analyticsEnabled : true)}
            className="flex-1 sm:flex-initial rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs"
          >
            {showCustomize ? "Save Choices" : "Accept All"}
          </button>
        </div>
      </div>
    </aside>
  );
}
