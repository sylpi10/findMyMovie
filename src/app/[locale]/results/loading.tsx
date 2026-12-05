import { Skeleton } from "@/components/ui/skeleton";

// Shown while matches + TMDB data load. No text: loading.tsx gets no params (no locale).
// Mirrors the results page layout (same width breakout and grid) to avoid a jump.
export default function ResultsLoading() {
  return (
    <section className="space-y-8 xl:-mx-40" aria-busy="true">
      <div className="space-y-3">
        <Skeleton className="h-9 w-64" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-24 rounded-full" />
          ))}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex gap-4 rounded-lg border p-4 sm:gap-6">
            <Skeleton className="h-[180px] w-[120px] shrink-0 rounded" />
            <div className="flex-1 space-y-3">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
