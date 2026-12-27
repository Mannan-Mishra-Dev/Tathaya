import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  Scale,
  Database,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Lock,
  Search,
} from "lucide-react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:py-16 space-y-12">
      {/* Page Header */}
      <div className="space-y-3 border-b border-border/60 pb-8">
        <div className="inline-flex items-center gap-1.5 rounded bg-primary/10 px-2.5 py-1 text-xs font-mono font-medium text-primary">
          <ShieldCheck className="h-4 w-4" />
          <span>Tathya Methodology &amp; Architecture</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
          About Tathya &amp; How We Verify News
        </h1>
        <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
          &ldquo;Tathya&rdquo; (Sanskrit/Hindi transliteration) means &ldquo;fact&rdquo; or &ldquo;truth.&rdquo;
          Tathya was created to reduce the friction of manual fact-checking, transforming the chaotic chore of opening dozens of browser tabs into a single, sourced, and auditable verification action.
        </p>
      </div>

      {/* Sourcing Architecture */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Database className="h-5 w-5 text-primary" />
          <span>Where Our Data Comes From</span>
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Tathya evaluates news claims by cross-referencing multiple authoritative sources rather than generating ungrounded AI answers. Every verification queries a tiered network of trusted fact-checking and reporting entities:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="rounded-lg border border-border bg-card p-4 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-primary font-mono">
              IFCN Fact-Checkers
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              International Fact-Checking Network signatories, including Alt News, BOOM Live, Vishvas News, PolitiFact, and Snopes with rigorous non-partisan methodology.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-card p-4 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-primary font-mono">
              News Wire Services
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Primary international and national news services including Reuters, Associated Press (AP), and Press Trust of India (PTI) with strict editorial corrections standards.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-card p-4 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-primary font-mono">
              Official &amp; Primary Data
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Government fact-checking units (e.g., PIB Fact Check), court judgments, gazette notifications, and domain authorities (WHO, NASA, Election Commissions).
            </p>
          </div>
        </div>

        {/* Workflow Diagram */}
        <div className="rounded-xl border border-border bg-card p-2 md:p-4 shadow-xs overflow-hidden mt-4">
          <Image
            src="/illustrations/news-verification.svg"
            alt="Tathya verification architecture diagram cross-referencing Tier 1 to Tier 4 evidence"
            width={800}
            height={500}
            className="w-full h-auto rounded-lg"
          />
        </div>
      </section>

      {/* Source Trust Tiers Table */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Scale className="h-5 w-5 text-primary" />
          <span>Source Trust Tiers</span>
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Each domain is assigned a Trust Tier that influences the weighting of supporting and contradicting evidence. Tiers are managed as configuration data and can be updated without deploying code.
        </p>

        <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 font-mono text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3">Tier</th>
                <th className="px-4 py-3">Classification</th>
                <th className="px-4 py-3">Definition &amp; Standards</th>
                <th className="px-4 py-3">Representative Outlets</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="px-4 py-3.5 font-bold font-mono text-emerald-700 dark:text-emerald-400">T1</td>
                <td className="px-4 py-3.5 font-semibold text-foreground">Highest Trust</td>
                <td className="px-4 py-3.5 text-muted-foreground">IFCN-accredited fact-checkers; official government statistics bodies; primary-source gazettes.</td>
                <td className="px-4 py-3.5 font-mono text-muted-foreground">Alt News, BOOM, PIB Fact Check, PolitiFact</td>
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-bold font-mono text-blue-700 dark:text-blue-300">T2</td>
                <td className="px-4 py-3.5 font-semibold text-foreground">High Trust</td>
                <td className="px-4 py-3.5 text-muted-foreground">Established global and national news wire services with strict editorial policies and published correction archives.</td>
                <td className="px-4 py-3.5 font-mono text-muted-foreground">Reuters, AP News, BBC, The Hindu</td>
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-bold font-mono text-amber-800 dark:text-amber-300">T3</td>
                <td className="px-4 py-3.5 font-semibold text-foreground">Moderate Trust</td>
                <td className="px-4 py-3.5 text-muted-foreground">Regional news outlets, broadcast networks, and specialized subject-matter organizations.</td>
                <td className="px-4 py-3.5 font-mono text-muted-foreground">NDTV, regional dailies, science podcasts</td>
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-bold font-mono text-purple-700 dark:text-purple-300">T4</td>
                <td className="px-4 py-3.5 font-semibold text-foreground">Low / Unverified</td>
                <td className="px-4 py-3.5 text-muted-foreground">Unvetted blogs, anonymous aggregators, and satirical publications. Weighted minimally or flagged as satire.</td>
                <td className="px-4 py-3.5 font-mono text-muted-foreground">The Onion, Babylon Bee, blog aggregators</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Credibility Score Bands & Philosophy */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Search className="h-5 w-5 text-primary" />
          <span>Credibility Score &amp; The &ldquo;Unverified&rdquo; Band</span>
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          The Credibility Score (0–100%) represents algorithmic confidence that an assertion is factual based on available evidence. We never present a score without contextual bands:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          <div className="rounded border border-emerald-500/30 bg-emerald-500/5 p-3">
            <div className="font-bold text-emerald-700 dark:text-emerald-300 text-xs">80% – 100%: Likely Genuine</div>
            <p className="text-[11px] text-muted-foreground mt-1">High-trust sources and official corroborations confirm accuracy.</p>
          </div>
          <div className="rounded border border-lime-500/30 bg-lime-500/5 p-3">
            <div className="font-bold text-lime-800 dark:text-lime-300 text-xs">55% – 79%: Leans Genuine</div>
            <p className="text-[11px] text-muted-foreground mt-1">Corroborated premise with minor details still developing.</p>
          </div>
          <div className="rounded border border-amber-500/30 bg-amber-500/5 p-3">
            <div className="font-bold text-amber-800 dark:text-amber-300 text-xs">45% – 54%: Unverified / Insufficient Evidence</div>
            <p className="text-[11px] text-muted-foreground mt-1">Evidence is thin or split equally. We state uncertainty clearly.</p>
          </div>
          <div className="rounded border border-orange-500/30 bg-orange-500/5 p-3">
            <div className="font-bold text-orange-800 dark:text-orange-300 text-xs">21% – 44%: Leans Fabricated</div>
            <p className="text-[11px] text-muted-foreground mt-1">Questioned or refuted by multiple accredited reporting bodies.</p>
          </div>
          <div className="rounded border border-red-500/30 bg-red-500/5 p-3">
            <div className="font-bold text-red-700 dark:text-red-300 text-xs">0% – 20%: Likely Fabricated</div>
            <p className="text-[11px] text-muted-foreground mt-1">Systematically debunked as false, fabricated, or deceptive.</p>
          </div>
          <div className="rounded border border-purple-500/30 bg-purple-500/5 p-3">
            <div className="font-bold text-purple-700 dark:text-purple-300 text-xs">Satire / Opinion</div>
            <p className="text-[11px] text-muted-foreground mt-1">Not scored numerically; flagged as non-factual humor or commentary.</p>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-muted/20 p-4 text-xs text-muted-foreground leading-relaxed">
          <strong className="text-foreground">Why the 45–54% &ldquo;Unverified&rdquo; Band matters:</strong> Unlike sensationalist tools, Tathya prioritizes trust over false certainty. When independent sources have not published verification or when reports directly contradict each other, Tathya transparently marks the topic as Unverified rather than guessing.
        </div>
      </section>

      {/* Explicit Non-Goals */}
      <section className="space-y-4 rounded-lg border border-border bg-card p-6">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          <span>What Tathya Does Not Do (Non-Goals)</span>
        </h2>
        <div className="space-y-3 text-xs text-muted-foreground leading-relaxed">
          <div className="flex items-start gap-2">
            <Lock className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div>
              <strong className="text-foreground">No Private Chat Crawling:</strong> Tathya respects digital privacy and platform security boundaries. We do not access encrypted WhatsApp groups, private Instagram Stories, or restricted Facebook groups. Users are invited to describe claims directly in text mode.
            </div>
          </div>
          <div className="flex items-start gap-2">
            <FileText className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div>
              <strong className="text-foreground">No Deepfake Forensic Pixel Scanning:</strong> v1.0 focuses on factual claim verification and text/video contextual sourcing. Pixel-level manipulation detection is planned for future versions.
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Scale className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div>
              <strong className="text-foreground">Probabilistic Guidance, Not Legal Rulings:</strong> Tathya provides statistical confidence and sourced reference links to assist citizen judgment. It does not provide legal adjudication or defamation findings.
            </div>
          </div>
        </div>
      </section>

      {/* CTA Back to Check */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-lg border border-primary/30 bg-primary/5 p-6">
        <div>
          <h3 className="text-base font-bold text-foreground">Ready to test a claim?</h3>
          <p className="text-xs text-muted-foreground">Paste any social media headline or rumor to get an instant evidence trail.</p>
        </div>
        <Link
          href="/"
          className="flex items-center gap-2 rounded bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition-colors shrink-0"
        >
          <span>Try Verification Now</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
