import type { RecipeView } from "@/lib/types/cook-types";
import { withRecipeView } from "@/lib/utils/recipe-view";

export function recipeShoppingHref(slug: string, view: RecipeView): string {
  return `/recipes/${slug}/shopping${withRecipeView("", view)}`;
}

export function menuShoppingHref(slug: string): string {
  return `/menus/${slug}/shopping`;
}
