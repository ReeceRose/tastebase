import type { ReactNode } from "react";
import {
  HomeActivitySkeleton,
  HomeFeatureSkeleton,
  HomeForgottenSkeleton,
  HomeRecentSkeleton,
  RecipeTileGridSkeleton,
} from "@/components/skeletons/home-skeletons";
import {
  JournalCardSkeleton,
  JournalTimelineSkeleton,
} from "@/components/skeletons/journal-skeletons";
import {
  RecipeLibraryResultsSkeleton,
  RecipeLibraryToolbarSkeleton,
} from "@/components/skeletons/recipe-library-skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { ViewMode } from "@/lib/types";

const titleClass =
  "text-[32px] leading-none font-extrabold tracking-[-0.03em] lg:text-title";

interface PageHeaderSkeletonProps {
  title: string | null;
  description: string | null;
  hasAction: boolean;
  hasBackLink: boolean;
}

function PageHeaderSkeleton({
  title,
  description,
  hasAction,
  hasBackLink,
}: PageHeaderSkeletonProps) {
  return (
    <div className="space-y-6">
      {hasBackLink && <Skeleton className="h-5 w-20 rounded-full" />}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3">
          {title ? (
            <h1 className={titleClass}>{title}</h1>
          ) : (
            <Skeleton className="h-8 w-64 max-w-full lg:h-12" />
          )}
          {description && (
            <p className="text-muted-foreground">{description}</p>
          )}
        </div>
        {hasAction && <Skeleton className="h-11 w-32 rounded-control" />}
      </div>
    </div>
  );
}

interface TitledPageSkeletonProps {
  title: string | null;
  description: string | null;
  hasAction: boolean;
  hasBackLink: boolean;
  children: ReactNode;
}

export function TitledPageSkeleton({
  title,
  description,
  hasAction,
  hasBackLink,
  children,
}: TitledPageSkeletonProps) {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeaderSkeleton
        title={title}
        description={description}
        hasAction={hasAction}
        hasBackLink={hasBackLink}
      />
      {children}
    </div>
  );
}

export function HomePageSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true">
      <Skeleton className="h-8 w-72 max-w-full lg:h-12" />
      <HomeFeatureSkeleton />
      <RecipeTileGridSkeleton />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <HomeRecentSkeleton />
        <HomeActivitySkeleton />
        <HomeForgottenSkeleton />
      </div>
    </div>
  );
}

interface RecipeLibraryPageSkeletonProps {
  title: string | null;
}

export function RecipeLibraryPageSkeleton({
  title,
}: RecipeLibraryPageSkeletonProps) {
  return (
    <TitledPageSkeleton
      title={title}
      description={null}
      hasAction={false}
      hasBackLink={false}
    >
      <RecipeLibraryToolbarSkeleton />
      <RecipeLibraryResultsSkeleton view={ViewMode.CARDS} />
    </TitledPageSkeleton>
  );
}

export function JournalPageSkeleton() {
  return (
    <TitledPageSkeleton
      title="Journal"
      description="What you've made, and anything worth remembering."
      hasAction
      hasBackLink={false}
    >
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <aside className="space-y-4 xl:order-2">
          <JournalCardSkeleton />
        </aside>
        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2].map((index) => (
              <Skeleton
                key={`journal-filter-skeleton-${index}`}
                className="h-9 w-24 rounded-full"
              />
            ))}
          </div>
          <JournalTimelineSkeleton />
        </div>
      </div>
    </TitledPageSkeleton>
  );
}

export function SettingsPageSkeleton() {
  return (
    <TitledPageSkeleton
      title="Settings"
      description={null}
      hasAction={false}
      hasBackLink={false}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_1fr]">
        <Skeleton className="h-11 w-full rounded-control lg:hidden" />
        <div className="hidden space-y-1 lg:block">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((index) => (
            <Skeleton
              key={`settings-nav-skeleton-${index}`}
              className="h-11 w-full rounded-xl"
            />
          ))}
        </div>
        <div className="min-w-0 max-w-3xl space-y-5">
          <div className="space-y-2">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-4 w-72 max-w-full rounded-full" />
          </div>
          <Skeleton className="h-24 w-full rounded-tile" />
          <Skeleton className="h-64 w-full rounded-tile" />
        </div>
      </div>
    </TitledPageSkeleton>
  );
}
