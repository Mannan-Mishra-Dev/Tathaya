import Link from "next/link";
import { ShieldCheck, Lock, Eye, Server, RefreshCw, ArrowLeft } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Tathya",
  description: "Learn how Tathya handles user privacy, data protection, and claim verification telemetry.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:py-16 space-y-10">
      {/* Header */}
      <div className="space-y-3 border-b border-border/60 pb-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Verification Engine</span>
        </Link>
        <div className="inline-flex items-center gap-1.5 rounded bg-primary/10 px-2.5 py-1 text-xs font-mono font-medium text-primary">
          <Lock className="h-3.5 w-3.5" />
          <span>Data Protection &amp; Telemetry Guidelines</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
          Privacy Policy
        </h1>
        <p className="text-sm text-muted-foreground">
          Last Updated: November 2026 &bull; Version 1.0.0
        </p>
      </div>

      {/* Overview */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Eye className="h-5 w-5 text-primary" />
          <span>1. Our Commitment to User Privacy</span>
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          At Tathya, we believe that fact-checking and disinformation detection should empower citizens without surveilling them. We prioritize data minimization, purpose limitation, and cryptographic security across every layer of our platform.
        </p>
      </section>

      {/* Information Collected */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Server className="h-5 w-5 text-primary" />
          <span>2. Information We Process</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-lg border border-border bg-card p-4 space-y-2">
            <h3 className="font-semibold text-foreground text-sm">Public Claim Submissions</h3>
            <p className="text-muted-foreground leading-relaxed">
              When you submit a URL or describe a claim, our engine normalizes the text and queries accredited fact-checking databases. Text queries are converted into anonymized SHA-256 hashes for 30-day deduplication cache.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 space-y-2">
            <h3 className="font-semibold text-foreground text-sm">Account &amp; Authentication Data</h3>
            <p className="text-muted-foreground leading-relaxed">
              If you register an account, we store your email address, display name, and a one-way bcrypt password hash. Plaintext passwords are never logged, stored, or transmitted.
            </p>
          </div>
        </div>
      </section>

      {/* Explicit Privacy Boundaries */}
      <section className="space-y-4 rounded-lg border border-primary/20 bg-primary/5 p-6">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          <span>3. What Tathya Does NOT Access (Privacy Boundaries)</span>
        </h2>
        <ul className="space-y-2.5 text-xs text-muted-foreground list-disc pl-5 leading-relaxed">
          <li>
            <strong className="text-foreground">Zero Private Network Crawling:</strong> We do not access encrypted messaging networks (WhatsApp, Signal, Telegram secret chats).
          </li>
          <li>
            <strong className="text-foreground">No Third-Party Data Brokering:</strong> We never sell, monetize, rent, or trade user claim histories or email addresses to advertisers or data aggregators.
          </li>
          <li>
            <strong className="text-foreground">Strict SSRF &amp; Local Network Isolation:</strong> Our crawler architecture strictly denies requests directed at private IP ranges, loopback addresses, or internal network endpoints.
          </li>
        </ul>
      </section>

      {/* Security & Cookies */}
      <section id="cookies" className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <RefreshCw className="h-5 w-5 text-primary" />
          <span>4. Cookie Policy &amp; Security Measures</span>
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Tathya utilizes strictly essential session cookies and opt-in telemetry cookies:
        </p>
        <ul className="space-y-1.5 text-xs text-muted-foreground list-disc pl-5">
          <li>
            <code className="text-primary font-mono">tathya_token</code> (Essential): Signed cryptographic HS256 JWT, httpOnly, secure, SameSite=Lax session token.
          </li>
          <li>
            <code className="text-primary font-mono">tathya_sessionId</code> (Essential): Ephemeral identifier used for anti-abuse rate-limiting (FR-15) and claim cache continuity.
          </li>
          <li>
            <code className="text-primary font-mono">theme</code> (Functional): Local preference for Light/Dark color scheme selection.
          </li>
          <li>
            <code className="text-primary font-mono">_ga / _ga_*</code> (Telemetry - Opt-In Only): Google Analytics 4 aggregate volume counter; loaded strictly after explicit consent is granted via the Cookie Preferences Banner.
          </li>
        </ul>
        <p className="text-xs text-muted-foreground">
          We strictly refuse to deploy cross-site retargeting, user profiling, or invasive advertising tracking cookies.
        </p>
      </section>

      {/* Contact */}
      <section className="border-t border-border/60 pt-6 text-xs text-muted-foreground space-y-2">
        <h3 className="font-semibold text-foreground text-sm">Questions or Data Deletion Requests</h3>
        <p>
          To request deletion of your account or historical verification logs, please submit a request via our{" "}
          <Link href="/contact" className="text-primary hover:underline font-medium">
            Contact &amp; Audit Queue
          </Link>{" "}
          or email us at <span className="font-mono text-primary">verify@tathya.io</span>.
        </p>
      </section>
    </div>
  );
}
