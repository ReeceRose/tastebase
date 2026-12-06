import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { recipes } from "@/db/schema.recipes";
import { loadShoppingRecipeData } from "@/lib/shopping/shopping-recipe-data";
import type {
  ShoppingData,
  ShoppingRecipe,
  ShoppingSource,
} from "@/lib/types/shopping-list-types";
import { recipeIsVisibleTo } from "@/lib/utils/linked-recipes";
import { expandRecipe } from "@/lib/utils/shopping-expand";

export async function findShoppingRecipe(
  slug: string,
  viewerId: string,
): Promise<ShoppingRecipe | null> {
  const [row] = await db
    .select({
      id: recipes.id,
      slug: recipes.slug,
      title: recipes.title,
      servings: recipes.servings,
      authorName: users.name,
    })
    .from(recipes)
    .innerJoin(users, eq(recipes.userId, users.id))
    .where(and(eq(recipes.slug, slug), recipeIsVisibleTo(viewerId)))
    .limit(1);
  return row ?? null;
}

// The recipe's own lines carry no dish name; a linked recipe's lines are
// named by the path from it, like "Balsamic Glaze"
function withoutOwnTitle(
  source: ShoppingSource,
  title: string,
): ShoppingSource {
  const prefix = `${title} › `;
  if (source.dishTitle === title) return { ...source, dishTitle: "" };
  if (source.dishTitle.startsWith(prefix)) {
    return { ...source, dishTitle: source.dishTitle.slice(prefix.length) };
  }
  return source;
}

// One batch of the recipe, with every line that links to a recipe the viewer
// can see replaced by that recipe's ingredients. Scaling happens later.
export async function loadRecipeShoppingData(
  recipe: ShoppingRecipe,
  viewerId: string,
): Promise<ShoppingData> {
  const data = await loadShoppingRecipeData([recipe.id], viewerId);
  const sources = expandRecipe(recipe.id, data, {
    dishId: recipe.id,
    dishTitle: recipe.title,
    factor: 1,
  }).map((source) => withoutOwnTitle(source, recipe.title));
  return { sources, uncounted: [] };
}
