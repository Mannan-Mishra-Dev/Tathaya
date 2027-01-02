"use client";

import { ErrorScreen } from "@/components/ui/error-screen";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <main><ErrorScreen onRetry={reset} reference={error.digest} global /></main>
      </body>
    </html>
  );
}
