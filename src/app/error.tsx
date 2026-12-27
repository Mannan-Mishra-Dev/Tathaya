"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { RotateCw, Home, AlertCircle, Mail } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Structured client logging
    console.error("[Tathya Route Error Boundary Caught]", {
      message: error.message,
      digest: error.digest,
      timestamp: new Date().toISOString(),
    });
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-6 animate-in fade-in duration-300">
      <div className="mx-auto max-w-xs">
        <Image
          src="/illustrations/error-state.svg"
          alt="Application error illustration"
          width={360}
          height={250}
          className="mx-auto h-auto w-full max-w-[280px]"
          priority
        />
      </div>

      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-destructive/20 bg-destructive/10 px-3 py-1 text-xs font-semibold text-destructive font-mono">
          <AlertCircle className="h-3.5 w-3.5" />
          <span>Application Failure • Recoverable</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Something went wrong loading this view
        </h1>
        <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
          {error.message || "An unexpected error occurred while rendering this interface. Your data has not been corrupted."}
        </p>
        {error.digest && (
          <p className="text-[11px] font-mono text-muted-foreground">
            Error Reference ID: {error.digest}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          onClick={() => reset()}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition-colors"
        >
          <RotateCw className="h-4 w-4" />
          <span>Retry Operation</span>
        </button>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
        >
          <Home className="h-4 w-4" />
          <span>Go to Home</span>
        </Link>
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
        >
          <Mail className="h-4 w-4" />
          <span>Report Problem</span>
        </Link>
      </div>
    </div>
  );
}
