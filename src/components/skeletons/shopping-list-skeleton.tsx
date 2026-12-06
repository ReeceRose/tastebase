import { Skeleton } from "@/components/ui/skeleton";

export function ShoppingListSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <div key={`shopping-row-skeleton-${index}`} className="flex gap-3">
          <Skeleton className="size-5 rounded-[7px]" />
          <div className="flex-1 space-y-2">
            <div className="flex justify-between">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-5 w-16" />
            </div>
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
      ))}
    </div>
  );
}
