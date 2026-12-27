import Link from "next/link";
import { ShieldCheck, Github, Globe } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-muted/20 py-10 transition-colors">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span>Tathya</span>
            <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-mono text-primary">v1.0</span>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
            &ldquo;Tathya&rdquo; (Sanskrit/Hindi transliteration) means &ldquo;fact&rdquo; or &ldquo;truth.&rdquo; Sourced credibility
            analysis across IFCN fact-checkers, news wires, and official advisories.
          </p>
        </div>

        {/* Primary and Legal Navigation */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <Link href="/" className="hover:text-foreground transition-colors">
            Verify Claim
          </Link>
          <Link href="/about" className="hover:text-foreground transition-colors">
            Methodology &amp; Tiers
          </Link>
          <Link href="/contact" className="hover:text-foreground transition-colors">
            Report Issue
          </Link>
          <Link href="/history" className="hover:text-foreground transition-colors">
            Saved History
          </Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-foreground transition-colors">
            Terms of Service
          </Link>
          <Link href="/admin" className="hover:text-foreground transition-colors">
            Admin Console
          </Link>
        </div>

        {/* Engine and Brand Version */}
        <div className="flex items-center gap-3 text-xs font-mono text-muted-foreground">
          <span>Engine: v1.0.0</span>
          <span className="h-3 w-px bg-border" />
          <a
            href="/"
            className="hover:text-foreground inline-flex items-center gap-1"
            title="Tathya Portal"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>Tathya</span>
          </a>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-6xl px-4 text-center text-[11px] text-muted-foreground">
        Disclaimer: Tathya computes probabilistic confidence and structured evidence trails; it does not constitute legal adjudication or court rulings. &copy; {new Date().getFullYear()} Tathya. All rights reserved.
      </div>
    </footer>
  );
}
