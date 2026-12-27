import Link from "next/link";
import { Scale, FileText, AlertTriangle, ArrowLeft, Shield } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — Tathya",
  description: "Terms and conditions governing the use of the Tathya news verification platform.",
};

export default function TermsOfServicePage() {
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
          <Scale className="h-3.5 w-3.5" />
          <span>Terms of Service &bull; Legal Agreement</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
          Terms of Service
        </h1>
        <p className="text-sm text-muted-foreground">
          Effective Date: November 2026 &bull; Version 1.0.0
        </p>
      </div>

      {/* Acceptance */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" />
          <span>1. Acceptance of Terms</span>
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          By accessing or using Tathya (&ldquo;the Service&rdquo;), you agree to be bound by these Terms of Service. If you do not agree to these terms, please refrain from using the platform.
        </p>
      </section>

      {/* Nature of the Service & Non-Adjudication Disclaimer */}
      <section className="space-y-4 rounded-lg border border-amber-500/30 bg-amber-500/5 p-6">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          <span>2. Probabilistic Evaluation &amp; Legal Disclaimer</span>
        </h2>
        <div className="space-y-2 text-xs text-muted-foreground leading-relaxed">
          <p>
            <strong className="text-foreground">Tathya computes probabilistic credibility confidence:</strong> All scores (0–100%), evidence groupings, and explanations reflect automated cross-referencing against publicly available fact-checkers, news wires, and primary records.
          </p>
          <p>
            <strong className="text-foreground">No Judicial or Legal Rulings:</strong> The outputs of Tathya do not constitute legal determinations, defamation judgments, or financial/medical advice. Citizens, journalists, and researchers are encouraged to inspect the direct outbound citations provided with each verdict.
          </p>
        </div>
      </section>

      {/* Acceptable Use */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          <span>3. Acceptable Use Policy</span>
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          You agree not to misuse the platform. Prohibited activities include:
        </p>
        <ul className="space-y-2 text-xs text-muted-foreground list-disc pl-5 leading-relaxed">
          <li>Attempting Server-Side Request Forgery (SSRF) against internal, loopback, or private infrastructure.</li>
          <li>Submitting abusive, defamatory, or unlawful materials through the dispute queue.</li>
          <li>Circumventing rate-limiting thresholds (5 checks/day for guests, 30 checks/day for registered users) via automated scrapers.</li>
          <li>Attempting unauthorized access to backoffice administrative consoles or private user records.</li>
        </ul>
      </section>

      {/* Disputes and Audit Queue */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold tracking-tight text-foreground">
          4. Verdict Dispute &amp; Correction Queue
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Tathya maintains an open audit queue. If you believe a verdict or evidence citation is inaccurate, outdated, or incomplete, you may submit a formal dispute via our{" "}
          <Link href="/contact?category=incorrect_verdict" className="text-primary hover:underline font-medium">
            Verdict Dispute Form
          </Link>
          . Submissions are reviewed by administrators and can trigger an evidence recheck.
        </p>
      </section>

      {/* Modifications */}
      <section className="border-t border-border/60 pt-6 text-xs text-muted-foreground space-y-2">
        <h3 className="font-semibold text-foreground text-sm">Modifications to Terms</h3>
        <p>
          We may update these terms periodically to reflect new platform capabilities or regulatory requirements. Continued use of the platform following updates constitutes agreement to the modified terms.
        </p>
      </section>
    </div>
  );
}
