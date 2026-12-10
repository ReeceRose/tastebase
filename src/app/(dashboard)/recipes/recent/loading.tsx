import { TitledPageSkeleton } from "@/components/skeletons/page-skeletons";
import { RecipeLibraryResultsSkeleton } from "@/components/skeletons/recipe-library-skeletons";
import { ViewMode } from "@/lib/types";

export default function RecentLoading() {
  return (
    <TitledPageSkeleton
      title="Recent"
      description={null}
      hasAction={false}
      hasBackLink={false}
    >
      <RecipeLibraryResultsSkeleton view={ViewMode.LIST} showCount={false} />
    </TitledPageSkeleton>
  );
}
