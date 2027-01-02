"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  Mail,
  Send,
  AlertCircle,
  CheckCircle2,
  ThumbsDown,
  RotateCw,
  Clock,
} from "lucide-react";
import { trackContactSubmit } from "@/lib/analytics/gtag";

export default function ContactPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted-foreground">Loading form...</div>}>
      <ContactFormContent />
    </Suspense>
  );
}

function ContactFormContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "general";
  const initialCheckId = searchParams.get("checkId") || "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [reasonCode, setReasonCode] = useState(initialCategory === "incorrect_verdict" ? "missing_evidence" : "");
  const [checkId, setCheckId] = useState(initialCheckId);
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successTicket, setSuccessTicket] = useState<{ reference: string; message: string } | null>(null);

  useEffect(() => {
    const qCat = searchParams.get("category");
    if (qCat) setCategory(qCat);
    const qCheck = searchParams.get("checkId");
    if (qCheck) {
      setCheckId(qCheck);
      setCategory("incorrect_verdict");
    }
  }, [searchParams]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("Please fill out all required fields.");
      return;
    }

    if (message.trim().length < 20) {
      setError("Please provide a bit more context in your message (minimum 20 characters).");
      return;
    }

    if (category === "incorrect_verdict" && !reasonCode) {
      setError("Please select the specific reason for disputing this verdict.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          category,
          reasonCode: category === "incorrect_verdict" ? reasonCode : undefined,
          checkId: checkId.trim() || undefined,
          message: message.trim(),
          website_trap: honeypot || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to submit feedback.");
      }

      setSuccessTicket({
        reference: json.ticketReference,
        message: json.message,
      });
      trackContactSubmit({ category, ticketReference: json.ticketReference });
      setMessage("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div data-tathya-page="contact" className="mx-auto max-w-2xl px-4 py-10 md:py-16">
      <div className="space-y-2 mb-8">
        <div className="inline-flex items-center gap-1.5 rounded bg-primary/10 px-2.5 py-1 text-xs font-mono font-medium text-primary">
          <Mail className="h-3.5 w-3.5" />
          <span>Support &amp; Feedback Pipeline</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {category === "incorrect_verdict" ? "Report an Incorrect Verdict" : "Contact the Tathya Team"}
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {category === "incorrect_verdict"
            ? "Help us refine source accuracy. Submitting an audit report flags the underlying query and source citations for immediate developer review."
            : "Have questions, feature suggestions, or press inquiries? Fill out the form below or email us directly."}
        </p>
      </div>

      {successTicket ? (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-6 space-y-4">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-base">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>Submission Received Successfully</span>
          </div>
          <p className="text-xs text-foreground leading-relaxed">
            {successTicket.message}
          </p>
          <div className="rounded bg-background/80 border p-3 font-mono text-xs text-foreground flex items-center justify-between">
            <span className="text-muted-foreground">Ticket Reference:</span>
            <span className="font-bold text-primary">{successTicket.reference}</span>
          </div>
          <button
            onClick={() => setSuccessTicket(null)}
            className="rounded bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Submit Another Query
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-lg border border-border bg-card p-6 shadow-sm space-y-4">
          {error && (
            <div className="rounded border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="contact-name" className="text-xs font-semibold text-foreground">
                Your Name <span className="text-destructive">*</span>
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. John Doe"
                className="w-full rounded border border-input bg-background px-3 py-2 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="contact-email" className="text-xs font-semibold text-foreground">
                Email Address <span className="text-destructive">*</span>
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded border border-input bg-background px-3 py-2 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="contact-category" className="text-xs font-semibold text-foreground">Category</label>
            <select
              id="contact-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="general">General Feedback / Inquiry</option>
              <option value="incorrect_verdict">Report Incorrect Verdict (Dispute Score)</option>
              <option value="bug">Report Technical Bug</option>
              <option value="feature">Feature Suggestion</option>
              <option value="other">Press &amp; Partnership</option>
            </select>
          </div>

          {/* Incorrect Verdict Specific Fields */}
          {category === "incorrect_verdict" && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <ThumbsDown className="h-4 w-4" />
                <span>Verdict Dispute Parameters</span>
              </div>

              <div className="space-y-1">
                <label htmlFor="contact-reason" className="text-xs font-semibold text-foreground">
                  Reason for Dispute <span className="text-destructive">*</span>
                </label>
                <select
                  id="contact-reason"
                  value={reasonCode}
                  onChange={(e) => setReasonCode(e.target.value)}
                  className="w-full rounded border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="missing_evidence">Missing Evidence — Authoritative source not cited</option>
                  <option value="score_too_high">Score Too High — Claim is actually fabricated/misleading</option>
                  <option value="score_too_low">Score Too Low — Claim is authentic and corroborated</option>
                  <option value="wrong_source_cited">Wrong Source Cited — Outdated or satiric publication</option>
                  <option value="other_dispute">Other Nuance / Exaggeration in reporting</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="contact-check-id" className="text-xs font-semibold text-foreground">Attached Check ID</label>
                <input
                  id="contact-check-id"
                  type="text"
                  value={checkId}
                  onChange={(e) => setCheckId(e.target.value)}
                  placeholder="e.g. chk_sample_garlic or leave blank if unknown"
                  className="w-full rounded border border-input bg-background px-3 py-2 font-mono text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <p className="text-[10px] text-muted-foreground">
                  Auto-populated when clicking &ldquo;This looks wrong&rdquo; from any result card.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-foreground">
              <label htmlFor="contact-message">
                Detailed Message / Evidence Citations <span className="text-destructive">*</span>
              </label>
              <span className="text-[11px] font-mono text-muted-foreground font-normal">
                {message.length} / 2000 chars
              </span>
            </div>
            <textarea
              id="contact-message"
              required
              rows={4}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Provide background, citations, or URLs to corroborate your feedback (min 20 characters)..."
              className="w-full rounded border border-input bg-background p-3 text-xs placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary resize-none"
            />
          </div>

          {/* Hidden honeypot anti-bot trap */}
          <div aria-hidden="true" className="hidden">
            <label htmlFor="website_trap">Leave this empty</label>
            <input
              id="website_trap"
              type="text"
              name="website_trap"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded bg-primary py-2.5 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {isLoading ? (
              <>
                <RotateCw className="h-3.5 w-3.5 animate-spin" />
                <span>Sending Report...</span>
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                <span>Submit Report to Review Queue</span>
              </>
            )}
          </button>

          <p className="text-[11px] text-muted-foreground text-center pt-1 leading-normal">
            Privacy Guarantee: Your contact information is strictly used to process this feedback and is never shared with third parties or advertisers.
          </p>
        </form>
      )}

      {/* Developer contact & SLA info (PRD §5.3) */}
      <div className="mt-8 rounded-lg border border-border/80 bg-muted/20 p-4 text-xs text-muted-foreground flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-primary shrink-0" />
          <span>Expected review response time: <strong>Within 24–48 hours</strong></span>
        </div>
        <div className="font-mono text-[11px]">
          Direct Admin: <span className="text-foreground">verify@tathya.io</span>
        </div>
      </div>
    </div>
  );
}
