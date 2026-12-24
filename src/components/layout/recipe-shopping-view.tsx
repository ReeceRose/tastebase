"use client";

import { useMemo } from "react";
import { ShoppingView } from "@/components/layout/shopping-view";
import type { MeasurementUnit } from "@/lib/types";
import type { RecipeShopping } from "@/lib/types/shopping-list-types";
import { servingsFactor } from "@/lib/utils/ingredient-scaling";
import {
  buildShoppingList,
  EMPTY_SHOPPING_EDITS,
  recipeShoppingSubtitle,
  scaleShoppingSources,
  shoppingNeeds,
} from "@/lib/utils/shopping-list";
import { recipeShoppingPdfUrl } from "@/lib/utils/shopping-pdf-url";

interface RecipeShoppingViewProps {
  shopping: RecipeShopping;
  chosenServings: number | null;
  system: MeasurementUnit;
  backHref: string;
}

export function RecipeShoppingView({
  shopping,
  chosenServings,
  system,
  backHref,
}: RecipeShoppingViewProps) {
  const { recipe, data } = shopping;
  const servings = recipe.servings ? (chosenServings ?? recipe.servings) : null;
  const factor = servingsFactor(recipe.servings, servings ?? 0);
  const { list, needs } = useMemo(() => {
    const sources = scaleShoppingSources(data.sources, factor);
    return {
      list: buildShoppingList(sources, EMPTY_SHOPPING_EDITS, system),
      needs: shoppingNeeds(sources, EMPTY_SHOPPING_EDITS),
    };
  }, [data.sources, factor, system]);

  return (
    <ShoppingView
      listId={`recipe:${recipe.id}`}
      slug={recipe.slug}
      title={recipe.title}
      subtitle={recipeShoppingSubtitle(servings)}
      list={list}
      needs={needs}
      uncounted={data.uncounted}
      emptyHint="Add ingredients to the recipe to see them here."
      backHref={backHref}
      backLabel="Back to recipe"
      pdfUrlFor={(choices, download) =>
        recipeShoppingPdfUrl(recipe.slug, servings, system, choices, download)
      }
      editor={null}
    />
  );
}
