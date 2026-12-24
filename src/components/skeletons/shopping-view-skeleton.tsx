import { Skeleton } from "@/components/ui/skeleton";

export function ShoppingViewSkeleton() {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-background"
      aria-busy="true"
    >
      <div className="mx-auto w-full max-w-2xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3">
        <div className="flex items-center gap-2">
          <Skeleton className="size-11 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-4 w-56 max-w-full" />
          </div>
        </div>
        <Skeleton className="mt-3 h-2.5 w-full rounded-full" />
        <Skeleton className="mt-2 h-5 w-36" />
      </div>
      <div className="min-h-0 flex-1 overflow-hidden px-4 pt-1">
        <div className="mx-auto max-w-2xl divide-y-2 divide-background overflow-hidden rounded-tile bg-card">
          {[0, 1, 2, 3, 4, 5, 6].map((index) => (
            <div
              key={`shopping-view-row-skeleton-${index}`}
              className="flex min-h-14 items-center gap-3 px-4 py-3.5"
            >
              <Skeleton className="size-7 shrink-0 rounded-sm" />
              <Skeleton className="h-5 w-36" />
              <Skeleton className="ml-auto h-5 w-16" />
            </div>
          ))}
        </div>
      </div>
      <div className="border-t-2 border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-2xl gap-3">
          <Skeleton className="h-13 w-36 rounded-control" />
          <Skeleton className="h-13 flex-1 rounded-control" />
        </div>
      </div>
    </div>
  );
}
