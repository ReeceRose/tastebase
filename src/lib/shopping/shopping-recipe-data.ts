import { and, asc, inArray } from "drizzle-orm";
import { db } from "@/db";
import { recipeIngredients, recipes } from "@/db/schema.recipes";
import type {
  ShoppingIngredientRow,
  ShoppingLinkedRecipe,
  ShoppingRecipeData,
} from "@/lib/types/shopping-list-types";
import { recipeIsVisibleTo } from "@/lib/utils/linked-recipes";

// Arancini links to arrabbiata sauce, which could link to a stock: three
// levels is plenty, and keeps a loop of links from running away
const MAX_LINK_DEPTH = 3;

async function loadShoppingIngredientRows(
  recipeIds: string[],
): Promise<ShoppingIngredientRow[]> {
  if (recipeIds.length === 0) return [];
  return db
    .select({
      id: recipeIngredients.id,
      recipeId: recipeIngredients.recipeId,
      name: recipeIngredients.name,
      amount: recipeIngredients.amount,
      unit: recipeIngredients.unit,
      notes: recipeIngredients.notes,
      isOptional: recipeIngredients.isOptional,
      linkedRecipeId: recipeIngredients.linkedRecipeId,
    })
    .from(recipeIngredients)
    .where(inArray(recipeIngredients.recipeId, recipeIds))
    .orderBy(asc(recipeIngredients.sortOrder));
}

async function loadVisibleLinked(
  recipeIds: string[],
  viewerId: string,
): Promise<Map<string, ShoppingLinkedRecipe>> {
  if (recipeIds.length === 0) return new Map();
  const rows = await db
    .select({ id: recipes.id, title: recipes.title })
    .from(recipes)
    .where(and(inArray(recipes.id, recipeIds), recipeIsVisibleTo(viewerId)));
  return new Map(rows.map((row) => [row.id, { title: row.title }]));
}

// The recipes' ingredients, then the ingredients of any recipe they link to
// that the viewer can see, a level at a time
export async function loadShoppingRecipeData(
  dishRecipeIds: string[],
  viewerId: string,
): Promise<ShoppingRecipeData> {
  const ingredients = new Map<string, ShoppingIngredientRow[]>();
  const linked = new Map<string, ShoppingLinkedRecipe>();
  let pending = dishRecipeIds;

  for (let depth = 0; depth <= MAX_LINK_DEPTH && pending.length > 0; depth++) {
    const rows = await loadShoppingIngredientRows(pending);
    for (const id of pending) ingredients.set(id, []);
    for (const row of rows) ingredients.get(row.recipeId)?.push(row);

    const linkIds = [
      ...new Set(
        rows.flatMap((row) =>
          row.linkedRecipeId && !linked.has(row.linkedRecipeId)
            ? [row.linkedRecipeId]
            : [],
        ),
      ),
    ];
    const visible = await loadVisibleLinked(linkIds, viewerId);
    for (const [id, info] of visible) linked.set(id, info);
    const unloaded = [...visible.keys()].filter((id) => !ingredients.has(id));
    pending = depth < MAX_LINK_DEPTH ? unloaded : [];
  }

  return { ingredients, linked };
}
