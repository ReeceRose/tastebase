import { RecipeRowsSkeleton } from "@/components/skeletons/recipe-library-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export function DinnerPicksSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-7 w-52" />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
        {[0, 1, 2].map((index) => (
          <Skeleton
            key={`dinner-pick-skeleton-${index}`}
            className="h-[132px] rounded-tile md:h-[320px]"
          />
        ))}
      </div>
      <Skeleton className="h-11 w-full rounded-control sm:w-52" />
    </div>
  );
}

export function RecipeTileGridSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-4 w-28 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
          <Skeleton
            key={`recipe-tile-skeleton-${index}`}
            className="min-h-[200px] rounded-tile"
          />
        ))}
      </div>
    </div>
  );
}

export function HomeRecentSkeleton() {
  return (
    <div className="rounded-tile bg-card p-6">
      <Skeleton className="mb-3 h-7 w-56" />
      <RecipeRowsSkeleton count={6} />
    </div>
  );
}

export function HomeForgottenSkeleton() {
  return (
    <div className="rounded-tile bg-card p-6">
      <Skeleton className="mb-3 h-7 w-48" />
      <RecipeRowsSkeleton count={5} />
    </div>
  );
}

export function HomeActivitySkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-7 w-52" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[0, 1].map((index) => (
          <Skeleton
            key={`house-cook-skeleton-${index}`}
            className="h-36 rounded-tile"
          />
        ))}
      </div>
      <div className="divide-y-2 divide-background rounded-tile bg-card px-5 py-2">
        {[0, 1].map((index) => (
          <div
            key={`house-line-skeleton-${index}`}
            className="grid grid-cols-[30px_1fr_auto] items-center gap-3 py-3"
          >
            <Skeleton className="size-[30px] rounded-full" />
            <Skeleton className="h-4 w-4/5 rounded-full" />
            <Skeleton className="h-3 w-14 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
