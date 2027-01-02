import { Skeleton } from "./skeleton";

export function CollectionSkeleton() {
  return (
    <div role="status" aria-label="Loading records" aria-busy="true" className="space-y-3">
      <span className="sr-only">Loading records</span>
      <div aria-hidden="true" className="space-y-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="space-y-3 rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-4">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-3/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
