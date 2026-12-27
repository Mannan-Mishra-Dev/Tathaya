import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Home, History, HelpCircle, ShieldCheck } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 md:py-24 text-center space-y-8 animate-in fade-in duration-300">
      <div className="mx-auto max-w-sm">
        <Image
          src="/illustrations/not-found.svg"
          alt="Page not found illustration"
          width={400}
          height={280}
          className="mx-auto h-auto w-full max-w-[320px]"
          priority
        />
      </div>

      <div className="space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-destructive/20 bg-destructive/10 px-3 py-1 text-xs font-semibold text-destructive font-mono">
          <span>HTTP 404 • Resource Not Located</span>
        </div>
        <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight text-foreground">
          The requested path doesn&apos;t exist
        </h1>
        <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
          The verification report, route, or document you are trying to view might have been moved, deleted, or was entered with a broken URL link.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition-colors"
        >
          <Home className="h-4 w-4" />
          <span>Return to News Verifier</span>
        </Link>
        <Link
          href="/history"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
        >
          <History className="h-4 w-4" />
          <span>View Past Checks</span>
        </Link>
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
        >
          <HelpCircle className="h-4 w-4" />
          <span>Contact Support</span>
        </Link>
      </div>
    </div>
  );
}
