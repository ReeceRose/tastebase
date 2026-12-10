import { Suspense } from "react";
import { MenusGrid } from "@/components/lists/menus-grid";
import { NewMenuButton } from "@/components/modals/new-menu-button";
import { MenusGridSkeleton } from "@/components/skeletons/menu-skeletons";

export const metadata = {
  title: "Menus | Tastebase",
  description: "Plan big meals by course, with a make-ahead plan",
};

export default function MenusPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] leading-none font-extrabold tracking-[-0.03em] lg:text-title">
            Menus
          </h1>
          <p className="mt-3 text-muted-foreground">
            Plan the big meals: dishes by course, and what to make ahead.
          </p>
        </div>
        <NewMenuButton />
      </div>
      <Suspense fallback={<MenusGridSkeleton />}>
        <MenusGrid />
      </Suspense>
    </div>
  );
}
