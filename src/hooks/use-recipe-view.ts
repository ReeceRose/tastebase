"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { RecipeView, RecipeViewChange } from "@/lib/types/cook-types";
import { parseRecipeView, withRecipeView } from "@/lib/utils/recipe-view";

// The address holds the choice so cook mode, a reload and the back button all
// see it. history.replaceState changes it without asking the server for the
// page again. Next applies that to useSearchParams a moment later, so the state
// here keeps the controls immediate and the effect reads the real address.
export function useRecipeView() {
  const query = useSearchParams().toString();
  const [view, setView] = useState<RecipeView>(() => parseRecipeView(query));

  // biome-ignore lint/correctness/useExhaustiveDependencies: query says when the address changed
  useEffect(() => {
    setView(parseRecipeView(window.location.search));
  }, [query]);

  const update = (change: RecipeViewChange) => {
    const next = { ...view, ...change };
    setView(next);
    const { pathname, search, hash } = window.location;
    try {
      window.history.replaceState(
        null,
        "",
        `${pathname}${withRecipeView(search, next)}${hash}`,
      );
    } catch {
      return;
    }
  };

  return { view, update };
}
