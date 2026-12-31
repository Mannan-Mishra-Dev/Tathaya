"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Globe,
  FileText,
  AlertTriangle,
  ExternalLink,
  RotateCw,
  Bookmark,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Sparkles,
  ArrowRight,
  Video,
  FileCode2,
  Info,
  Clock,
  ThumbsDown,
  Layers,
} from "lucide-react";
import { trackClaimVerification, trackVerificationResult } from "@/lib/analytics/gtag";
import { VerificationSkeleton } from "@/components/verification/verification-skeleton";
import type { StoredCheck, StoredEvidenceItem } from "@/lib/store/repository";

export default function HomePage() {
  const [inputMode, setInputMode] = useState<"url" | "text">("url");
  const [urlInput, setUrlInput] = useState("");
  const [textInput, setTextInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [databaseUnavailable, setDatabaseUnavailable] = useState(false);
  const [isCheckingDatabase, setIsCheckingDatabase] = useState(false);
  const requestInFlight = useRef(false);
  const retryInFlight = useRef(false);
  const lastRecheck = useRef(false);
  const lastRequest = useRef<{ input: string; mode: "url" | "text"; key: string } | null>(null);
  const [currentCheck, setCurrentCheck] = useState<StoredCheck | null>(null);
  const [isCachedResult, setIsCachedResult] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const sampleQueries = [
    {
      title: "Viral WhatsApp Remedy",
      type: "text" as const,
      query: "Drinking boiled garlic water cures pneumonia and prevents virus transmission entirely.",
      tag: "Fabricated",
    },
    {
      title: "ISRO Satellite Launch",
      type: "url" as const,
      query: "https://www.thehindu.com/sci-tech/science/isro-launches-next-gen-weather-satellite/article67890.ece",
      tag: "Genuine",
    },
    {
      title: "Satire Article",
      type: "url" as const,
      query: "https://www.theonion.com/scientists-discover-sleep-was-just-a-marketing-trick-1851234567",
      tag: "Satire",
    },
    {
      title: "Policy & Tariff Rumor",
      type: "text" as const,
      query: "I heard the government banned all agricultural onion exports starting this week.",
      tag: "Mixed / Nuanced",
    },
  ];

  const currentInputValue = inputMode === "url" ? urlInput : textInput;
  const isSubmitDisabled =
    isLoading || isCheckingDatabase ||
    (inputMode === "url" && !urlInput.trim()) ||
    (inputMode === "text" && textInput.trim().length < 15);

  async function handleVerify(overrideInput?: string, overrideMode?: "url" | "text") {
    if (requestInFlight.current || retryInFlight.current) return;
    const mode = overrideMode || inputMode;
    const raw = (overrideInput !== undefined ? overrideInput : currentInputValue).trim();

    if (!raw) return;
    if (mode === "text" && raw.length < 15) {
      setError("Please describe the claim with at least 15 characters to allow factual cross-referencing.");
      return;
    }

    requestInFlight.current = true;
    lastRecheck.current = false;
    const previous = lastRequest.current;
    const requestKey = previous?.input === raw && previous.mode === mode ? previous.key : crypto.randomUUID();
    lastRequest.current = { input: raw, mode, key: requestKey };
    setDatabaseUnavailable(false);
    setError(null);
    setIsLoading(true);
    setSavedSuccess(false);
    setLoadingStage("Cross-referencing claim across verified source registry...");

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 35000);

    try {
      const res = await fetch("/api/checks", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": requestKey },
        signal: controller.signal,
        body: JSON.stringify({
          input: raw,
          inputType: mode,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.error?.code === "PERSISTENCE_UNAVAILABLE") setDatabaseUnavailable(true);
        throw new Error(json.error?.message || "Failed to complete verification.");
      }

      setCurrentCheck(json.data);
      setIsCachedResult(Boolean(json.isCached));
      trackClaimVerification({ mode, length: raw.length });
      if (json.data) {
        trackVerificationResult({
          band: json.data.band,
          score: json.data.score,
          isDeveloping: json.data.isDeveloping,
        });
      }
    } catch (err: unknown) {
      if ((err as Error).name === "AbortError") {
        setError(
          "Verification request timed out (35s). External fact-check retrieval took too long. Click Retry to re-run.",
        );
      } else {
        setError((err as Error).message || "A network failure occurred. Please check your connection.");
      }
    } finally {
      clearTimeout(timeoutId);
      requestInFlight.current = false;
      setIsLoading(false);
      setLoadingStage("");
    }
  }

  async function handleRetry() {
    const previous = lastRequest.current;
    if ((!previous && !lastRecheck.current) || requestInFlight.current || retryInFlight.current) return;
    async function repeatRequest() {
      if (lastRecheck.current) await handleRecheck();
      else if (previous) await handleVerify(previous.input, previous.mode);
    }
    if (!databaseUnavailable) {
      await repeatRequest();
      return;
    }
    retryInFlight.current = true;
    setIsCheckingDatabase(true);
    let recovered = false;
    try {
      const response = await fetch("/api/health/database", { cache: "no-store" });
      recovered = response.ok;
      if (!recovered) setError("The database is still unavailable. Please try again shortly.");
    } catch {
      setError("Could not check database status. Please try again.");
    } finally {
      retryInFlight.current = false;
      setIsCheckingDatabase(false);
    }
    if (recovered) await repeatRequest();
  }

  async function handleRecheck() {
    if (!currentCheck || requestInFlight.current || retryInFlight.current) return;
    requestInFlight.current = true;
    lastRecheck.current = true;
    setDatabaseUnavailable(false);
    setIsLoading(true);
    setError(null);
    setLoadingStage("Refreshing live evidence trail...");
    try {
      const res = await fetch(`/api/checks/${currentCheck.id}/recheck`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        if (json.error?.code === "PERSISTENCE_UNAVAILABLE") setDatabaseUnavailable(true);
        throw new Error(json.error?.message || "Recheck failed");
      }
      setCurrentCheck(json.data);
      setIsCachedResult(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      requestInFlight.current = false;
      setIsLoading(false);
      setLoadingStage("");
    }
  }

  function handleSaveToHistory() {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 4000);
  }

  function loadSample(sample: (typeof sampleQueries)[0]) {
    setInputMode(sample.type);
    if (sample.type === "url") {
      setUrlInput(sample.query);
    } else {
      setTextInput(sample.query);
    }
    handleVerify(sample.query, sample.type);
  }

  // Visual cues based on score & band
  function getScoreBadge(score: number | null, band: string | null) {
    if (score === null || band?.toLowerCase().includes("satire")) {
      return {
        bg: "bg-purple-500/10 dark:bg-purple-950/40 border-purple-500/30 text-purple-700 dark:text-purple-300",
        scoreColor: "text-purple-700 dark:text-purple-300",
        label: "Satire / Opinion",
        icon: <Sparkles className="h-4 w-4" />,
      };
    }
    if (score >= 80) {
      return {
        bg: "bg-emerald-500/10 dark:bg-emerald-950/40 border-emerald-500/30 text-emerald-700 dark:text-emerald-300",
        scoreColor: "text-emerald-700 dark:text-emerald-300",
        label: "Likely Genuine",
        icon: <CheckCircle2 className="h-4 w-4" />,
      };
    }
    if (score >= 55) {
      return {
        bg: "bg-lime-500/10 dark:bg-lime-950/40 border-lime-500/30 text-lime-800 dark:text-lime-300",
        scoreColor: "text-lime-800 dark:text-lime-300",
        label: "Leans Genuine",
        icon: <CheckCircle2 className="h-4 w-4" />,
      };
    }
    if (score >= 45) {
      return {
        bg: "bg-amber-500/10 dark:bg-amber-950/40 border-amber-500/30 text-amber-800 dark:text-amber-300",
        scoreColor: "text-amber-800 dark:text-amber-300",
        label: "Unverified / Insufficient Evidence",
        icon: <HelpCircle className="h-4 w-4" />,
      };
    }
    if (score >= 21) {
      return {
        bg: "bg-orange-500/10 dark:bg-orange-950/40 border-orange-500/30 text-orange-800 dark:text-orange-300",
        scoreColor: "text-orange-800 dark:text-orange-300",
        label: "Leans Fabricated",
        icon: <AlertTriangle className="h-4 w-4" />,
      };
    }
    return {
      bg: "bg-red-500/10 dark:bg-red-950/40 border-red-500/30 text-red-700 dark:text-red-300",
      scoreColor: "text-red-700 dark:text-red-300",
      label: "Likely Fabricated",
      icon: <XCircle className="h-4 w-4" />,
    };
  }

  const badge = currentCheck ? getScoreBadge(currentCheck.score, currentCheck.band) : null;

  const supportingItems = currentCheck?.evidenceItems.filter((e) => e.stance === "supporting") || [];
  const contradictingItems = currentCheck?.evidenceItems.filter((e) => e.stance === "contradicting") || [];
  const relatedItems = currentCheck?.evidenceItems.filter((e) => e.stance === "related") || [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      {/* Hero Header */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary mb-4">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Independent AI-Assisted Fact Verification</span>
        </div>
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-foreground">
          Verify news with sourced evidence
        </h1>
        <p className="mt-3 text-muted-foreground text-sm md:text-base leading-relaxed">
          Paste a link or describe any claim you heard. Tathya cross-references curated fact-checkers, news wires,
          and primary government records to compute a transparent credibility score.
        </p>
      </div>

      {/* Input Box Card */}
      <div className="rounded-lg border border-border bg-card shadow-sm p-4 md:p-6 mb-8 transition-all">
        {/* Mode Toggle Tabs */}
        <div className="flex items-center justify-between border-b border-border/70 pb-3 mb-4">
          <div className="flex gap-2">
            <button
              onClick={() => {
                setInputMode("url");
                setError(null);
              }}
              className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                inputMode === "url"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Paste a Link (URL)</span>
            </button>
            <button
              onClick={() => {
                setInputMode("text");
                setError(null);
              }}
              className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                inputMode === "text"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Describe it instead</span>
            </button>
          </div>

          <div className="text-[11px] font-mono text-muted-foreground hidden sm:block">
            {inputMode === "url" ? "Supports X, YouTube, News websites" : "Min. 15 characters required"}
          </div>
        </div>

        {/* Dynamic Input */}
        {inputMode === "url" ? (
          <div>
            <div className="relative">
              <label htmlFor="url-verification-input" className="sr-only">
                News article or social media post URL
              </label>
              <input
                id="url-verification-input"
                type="url"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  setError(null);
                }}
                onKeyDown={(e) => e.key === "Enter" && !isSubmitDisabled && handleVerify()}
                placeholder="https://example.com/news-story or X / YouTube post URL"
                className="w-full rounded border border-input bg-background px-3.5 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Tip: Closed platforms like WhatsApp forwards do not have public URLs. Use &ldquo;Describe it instead&rdquo; to paste text.
            </p>
          </div>
        ) : (
          <div>
            <label htmlFor="text-claim-input" className="sr-only">
              Claim statement or rumor text to verify
            </label>
            <textarea
              id="text-claim-input"
              value={textInput}
              onChange={(e) => {
                setTextInput(e.target.value);
                setError(null);
              }}
              rows={3}
              placeholder="e.g. 'I heard the government banned onion exports starting this week.'"
              className="w-full rounded border border-input bg-background p-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
            />
            <div className="mt-1 flex items-center justify-between text-[11px]">
              <span className={textInput.trim().length < 15 ? "text-amber-800 dark:text-amber-300" : "text-emerald-700 dark:text-emerald-300"}>
                {textInput.trim().length} / 15 min characters
              </span>
              <span className="text-muted-foreground">Enter claim keywords or verbatim forward text</span>
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mt-3 rounded border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-start justify-between gap-3">
            <div className="flex items-start gap-2 flex-1">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">{error}</p>
                {inputMode === "url" && (
                  <button
                    onClick={() => setInputMode("text")}
                    className="mt-1 underline font-semibold text-destructive hover:opacity-80 block"
                  >
                    Switch to text description mode instead
                  </button>
                )}
              </div>
            </div>
            <button
              onClick={handleRetry}
              disabled={isLoading || isCheckingDatabase}
              className="rounded border border-destructive/40 bg-background px-3 py-1 font-semibold hover:bg-muted transition-colors shrink-0"
            >
              {isCheckingDatabase ? "Checking..." : "Retry"}
            </button>
          </div>
        )}

        {/* CTA & Loading state */}
        <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-border/40">
          <div className="text-xs text-muted-foreground font-mono">
            {isLoading ? (
              <div className="flex items-center gap-2 text-primary font-medium">
                <RotateCw className="h-3.5 w-3.5 animate-spin" />
                <span>{loadingStage}</span>
              </div>
            ) : (
              <span>Scoring Engine: v1.0.0 (IFCN &amp; PIB allow-list)</span>
            )}
          </div>

          <button
            onClick={() => handleVerify()}
            disabled={isSubmitDisabled}
            aria-busy={isLoading}
            className="flex items-center justify-center gap-2 rounded bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isLoading ? (
              <>
                <RotateCw className="h-4 w-4 animate-spin" />
                <span>Analyzing...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                <span>Check News</span>
              </>
            )}
          </button>
        </div>

        {/* Sample queries bar */}
        <div className="mt-6 pt-4 border-t border-border/50">
          <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 text-primary" />
            <span>Try sample claims to test verification:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
            {sampleQueries.map((sample, idx) => (
              <button
                key={idx}
                onClick={() => loadSample(sample)}
                disabled={isLoading || isCheckingDatabase}
                className="flex flex-col text-left rounded border border-border/70 bg-muted/30 p-2.5 text-xs hover:bg-muted/70 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-center justify-between font-semibold text-foreground">
                  <span>{sample.title}</span>
                  <span className="text-[10px] font-mono px-1 rounded bg-secondary">{sample.tag}</span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground line-clamp-1">{sample.query}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading && <VerificationSkeleton />}

      {/* Result Panel */}
      {!isLoading && currentCheck && badge && (
        <div className="space-y-6 animate-in fade-in-50 duration-300">
          {/* Main Verdict Card */}
          <div className="rounded-lg border border-border bg-card shadow-sm p-6 overflow-hidden relative">
            {/* Top Info Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-border/60 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground font-mono">
                <Clock className="h-3.5 w-3.5" />
                <span>Checked: {new Date(currentCheck.createdAt).toLocaleDateString()} {new Date(currentCheck.createdAt).toLocaleTimeString()}</span>
                {isCachedResult && (
                  <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                    Cached Result (0 API latency)
                  </span>
                )}
              </div>

              {/* Actions: Recheck, Save, Report */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRecheck}
                  disabled={isLoading}
                  className="flex items-center gap-1 rounded border border-border px-2.5 py-1 text-xs hover:bg-muted transition-colors"
                  title="Re-check now bypassing cache"
                >
                  <RotateCw className="h-3 w-3" />
                  <span>Re-check now</span>
                </button>
                <button
                  onClick={handleSaveToHistory}
                  className="flex items-center gap-1 rounded border border-border px-2.5 py-1 text-xs hover:bg-muted transition-colors"
                >
                  <Bookmark className="h-3 w-3" />
                  <span>{savedSuccess ? "Saved!" : "Save"}</span>
                </button>
                <Link
                  href={`/contact?category=incorrect_verdict&checkId=${currentCheck.id}`}
                  className="flex items-center gap-1 rounded border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                  title="Report this result as inaccurate"
                >
                  <ThumbsDown className="h-3 w-3" />
                  <span>This looks wrong</span>
                </Link>
              </div>
            </div>

            {/* Score & Verdict Banner */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              {/* Score Display */}
              <div className="flex flex-col items-center justify-center p-6 rounded-lg border bg-muted/20 text-center">
                <div className="text-xs uppercase font-mono tracking-wider text-muted-foreground mb-1">
                  Evidence Score · not a probability
                </div>
                {currentCheck.score !== null ? (
                  <div className={`text-5xl md:text-6xl font-black tracking-tight ${badge.scoreColor}`}>
                    {currentCheck.score} / 100
                  </div>
                ) : (
                  <div className={`text-2xl font-bold tracking-tight ${badge.scoreColor}`}>
                    Not Scored
                  </div>
                )}
                <div className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badge.bg}`}>
                  {badge.icon}
                  <span>{currentCheck.band}</span>
                </div>
              </div>

              {/* Normalized Claim & Explanation */}
              <div className="md:col-span-2 space-y-3">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-1">
                    Normalized Claim Evaluated:
                  </div>
                  <h2 className="text-lg font-bold text-foreground leading-snug">
                    &ldquo;{currentCheck.normalizedClaim || currentCheck.rawInput}&rdquo;
                  </h2>
                </div>

                <div className="rounded border border-border/80 bg-background/50 p-3.5 text-sm text-foreground leading-relaxed">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-primary mb-1">
                    <Info className="h-3.5 w-3.5" />
                    <span>Plain-Language Verdict Explanation</span>
                  </div>
                  <p>{currentCheck.explanation}</p>
                </div>

                {currentCheck.retrievalDetails?.providers?.length ? (
                  <div className="rounded border border-border p-3 text-xs space-y-1">
                    <div className="font-semibold">Evidence retrieval {isCachedResult ? "· cached result" : ""}</div>
                    {currentCheck.retrievalDetails.providers.map(report => (
                      <div key={report.provider} className="text-muted-foreground">
                        <span className="font-medium">{report.provider === "fact-check-google" ? "Google Fact Check Tools" : report.provider}</span>
                        {" · "}{report.status.replace(/_/g, " ")}{" · "}{report.count} sources{" · "}{report.message}
                        {" · "}{new Date(report.checkedAt).toLocaleString()}
                      </div>
                    ))}
                  </div>
                ) : null}
                {currentCheck.status === "partial" && (
                  <div className="rounded border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                    Partial verification. {currentCheck.partialReason || "Some evidence could not be checked."}
                  </div>
                )}
                {currentCheck.isDeveloping && (
                  <div className="flex items-center gap-2 rounded border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>Evidence as of now — this story is actively developing. Check back later for updates.</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Two-Column Evidence Trail (PRD §5.1, SRS FR-08, FR-10) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                  <Layers className="h-5 w-5 text-primary" />
                  <span>Sourced Evidence Trail</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Cross-referenced evidence with verified trust tiers and direct source URLs.
                </p>
              </div>
              <div className="text-xs font-mono text-muted-foreground">
                Total Sources: {currentCheck.evidenceItems.length}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Supporting Column */}
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-emerald-500/20">
                  <div className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300 text-sm">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Supporting Evidence ({supportingItems.length})</span>
                  </div>
                  <span className="text-[11px] font-mono text-emerald-800 dark:text-emerald-300">Corroborates claim</span>
                </div>

                {supportingItems.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground border border-dashed border-border/80 rounded">
                    No verified independent sources found supporting this assertion.
                  </div>
                ) : (
                  supportingItems.map((item) => <EvidenceCard key={item.id} item={item} />)
                )}
              </div>

              {/* Contradicting Column */}
              <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-red-500/20">
                  <div className="flex items-center gap-2 font-semibold text-red-800 dark:text-red-300 text-sm">
                    <XCircle className="h-4 w-4" />
                    <span>Contradicting Evidence ({contradictingItems.length})</span>
                  </div>
                  <span className="text-[11px] font-mono text-red-800 dark:text-red-300">Debunks or refutes claim</span>
                </div>

                {contradictingItems.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground border border-dashed border-border/80 rounded">
                    No verified contradictory findings or official denials recorded.
                  </div>
                ) : (
                  contradictingItems.map((item) => <EvidenceCard key={item.id} item={item} />)
                )}
              </div>
            </div>

            {/* Related / Inconclusive Group (FR-08) */}
            {relatedItems.length > 0 && (
              <div className="mt-4 rounded-lg border border-border bg-muted/20 p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-border/60">
                  <div className="flex items-center gap-2 font-semibold text-foreground text-sm">
                    <HelpCircle className="h-4 w-4 text-muted-foreground" />
                    <span>Related &amp; Inconclusive Context ({relatedItems.length})</span>
                  </div>
                  <span className="text-[11px] font-mono text-muted-foreground">Context only</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {relatedItems.map((item) => (
                    <EvidenceCard key={item.id} item={item} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function EvidenceCard({ item }: { item: StoredEvidenceItem }) {
  const tierBadges: Record<string, { label: string; class: string }> = {
    T1: { label: "Tier 1: IFCN / Official", class: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" },
    T2: { label: "Tier 2: News Wire", class: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30" },
    T3: { label: "Tier 3: Regional / Expert", class: "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30" },
    T4: { label: "Tier 4: Unvetted", class: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30" },
  };

  const currentTier = tierBadges[item.trustTier] || tierBadges.T3;

  function getTypeIcon(type: string) {
    if (type === "video") return <Video className="h-3.5 w-3.5 text-blue-500" />;
    if (type === "document") return <FileCode2 className="h-3.5 w-3.5 text-purple-500" />;
    return <FileText className="h-3.5 w-3.5 text-slate-500" />;
  }

  return (
    <div className="rounded border border-border bg-card p-3 shadow-2xs hover:border-primary/40 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-xs text-foreground">{item.sourceName}</span>
          <span className="text-[10px] font-mono text-muted-foreground">({item.sourceDomain})</span>
          <span className={`rounded border px-1.5 py-0.2 text-[9px] font-mono font-medium ${currentTier.class}`}>
            {currentTier.label}
          </span>
        </div>

        <div className="flex items-center gap-1 text-[10px] font-mono text-muted-foreground shrink-0">
          {getTypeIcon(item.contentType)}
          <span className="capitalize">{item.contentType}</span>
        </div>
      </div>

      <p className="mt-2 text-xs text-foreground leading-relaxed">
        {item.summary}
      </p>

      {item.retrievedAt && <div className="mt-2 text-[10px] text-muted-foreground">Retrieved {new Date(item.retrievedAt).toLocaleString()} {item.providerName ? " · " + item.providerName : ""}</div>}
      <div className="mt-2.5 flex items-center justify-between text-[11px] pt-2 border-t border-border/40">
        <span className="text-muted-foreground font-mono text-[10px]">
          {item.publishedAt ? new Date(item.publishedAt).toLocaleDateString() : "Publication date unavailable"}
        </span>

        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 font-medium text-primary hover:underline"
        >
          <span>View Source</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
