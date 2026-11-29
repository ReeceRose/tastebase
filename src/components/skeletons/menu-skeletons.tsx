import { Skeleton } from "@/components/ui/skeleton";

export function MenusGridSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <Skeleton className="h-6 w-32" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Skeleton
            key={`menu-tile-skeleton-${index}`}
            className="min-h-[200px] rounded-tile"
          />
        ))}
      </div>
    </div>
  );
}

export function MenuPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-[220px] rounded-hero" />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <div className="space-y-4 rounded-tile bg-card p-6">
          <Skeleton className="h-7 w-28" />
          {[0, 1, 2].map((index) => (
            <div
              key={`menu-course-skeleton-${index}`}
              className="space-y-3 pt-2"
            >
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-12 w-full rounded-control" />
              <Skeleton className="h-12 w-full rounded-control" />
            </div>
          ))}
        </div>
        <div className="space-y-4 rounded-tile bg-card p-6">
          <Skeleton className="h-7 w-24" />
          {[0, 1, 2, 3].map((index) => (
            <Skeleton
              key={`menu-task-skeleton-${index}`}
              className="h-14 w-full rounded-control"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
