"use client";

import { ErrorScreen } from "@/components/ui/error-screen";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorScreen onRetry={reset} reference={error.digest} />;
}
