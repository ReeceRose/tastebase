import { MenusGridSkeleton } from "@/components/skeletons/menu-skeletons";
import { TitledPageSkeleton } from "@/components/skeletons/page-skeletons";

export default function MenusLoading() {
  return (
    <TitledPageSkeleton
      title="Menus"
      description="Plan the big meals: dishes by course, and what to make ahead."
      hasAction
      hasBackLink={false}
    >
      <MenusGridSkeleton />
    </TitledPageSkeleton>
  );
}
