"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Tathya Global Catastrophic Error]", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center p-6 bg-slate-50 text-slate-900 font-sans antialiased">
        <div className="max-w-md w-full rounded-xl border border-red-200 bg-white p-6 shadow-xl text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700 font-bold text-xl">
            !
          </div>
          <h1 className="text-xl font-bold tracking-tight">System Initialization Error</h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            A fatal error occurred before the root application layout could be rendered.
          </p>
          <div className="pt-2">
            <button
              onClick={() => reset()}
              className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors"
            >
              Restart Application
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
