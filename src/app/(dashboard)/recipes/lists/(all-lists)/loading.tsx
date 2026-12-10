import { TitledPageSkeleton } from "@/components/skeletons/page-skeletons";
import { RecipeListsSkeleton } from "@/components/skeletons/recipe-lists-skeleton";

export default function ListsLoading() {
  return (
    <TitledPageSkeleton
      title="Lists"
      description="Your own lists of recipes. Only you can see them."
      hasAction
      hasBackLink={false}
    >
      <RecipeListsSkeleton />
    </TitledPageSkeleton>
  );
}
