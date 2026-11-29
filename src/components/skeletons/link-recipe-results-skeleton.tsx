import { Skeleton } from "@/components/ui/skeleton";

export function LinkRecipeResultsSkeleton() {
  return (
    <div className="space-y-1">
      {[0, 1, 2].map((index) => (
        <div
          key={`link-recipe-result-skeleton-${index}`}
          className="flex items-center gap-3 p-2"
        >
          <Skeleton className="size-12 shrink-0 rounded-control" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
