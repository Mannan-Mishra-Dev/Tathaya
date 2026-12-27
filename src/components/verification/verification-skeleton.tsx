import { Skeleton } from "@/components/ui/skeleton";

export function VerificationSkeleton() {
  return (
    <div
      aria-label="Analyzing claim and cross-referencing evidence..."
      aria-busy="true"
      className="space-y-6 pt-4"
    >
      {/* Credibility Score Banner Skeleton */}
      <div className="rounded-xl border border-border/80 bg-card p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-border/60">
          <div className="space-y-3 flex-1">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-28 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-md" />
            </div>
            <Skeleton className="h-8 w-3/4 rounded-md" />
            <Skeleton className="h-4 w-full max-w-xl rounded-md" />
          </div>
          <div className="flex items-center gap-4">
            <Skeleton className="h-20 w-24 rounded-lg" />
          </div>
        </div>

        {/* Breakdown bar skeleton */}
        <div className="pt-6 space-y-2">
          <div className="flex justify-between">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-16" />
          </div>
          <Skeleton className="h-3 w-full rounded-full" />
        </div>
      </div>

      {/* Two Column Evidence Catalog Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Supporting Column */}
        <div className="rounded-xl border border-border/70 bg-card/60 p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border/50">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-5 rounded-full" />
              <Skeleton className="h-5 w-40" />
            </div>
            <Skeleton className="h-5 w-8 rounded-full" />
          </div>
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="p-3.5 rounded-lg border border-border/50 bg-background space-y-2">
                <div className="flex justify-between items-center">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-4 w-12 rounded" />
                </div>
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-4/5" />
                <div className="flex justify-between pt-1">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Contradicting Column */}
        <div className="rounded-xl border border-border/70 bg-card/60 p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border/50">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-5 rounded-full" />
              <Skeleton className="h-5 w-44" />
            </div>
            <Skeleton className="h-5 w-8 rounded-full" />
          </div>
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="p-3.5 rounded-lg border border-border/50 bg-background space-y-2">
                <div className="flex justify-between items-center">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-4 w-12 rounded" />
                </div>
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-4/5" />
                <div className="flex justify-between pt-1">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
