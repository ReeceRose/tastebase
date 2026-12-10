import { TitledPageSkeleton } from "@/components/skeletons/page-skeletons";
import { RecipeTagsSkeleton } from "@/components/skeletons/recipe-tags-skeleton";

export default function TagsLoading() {
  return (
    <TitledPageSkeleton
      title="Tags"
      description="Pick a tag to see every recipe filed under it."
      hasAction={false}
      hasBackLink={false}
    >
      <RecipeTagsSkeleton />
    </TitledPageSkeleton>
  );
}
