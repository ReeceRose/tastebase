import { and, asc, inArray } from "drizzle-orm";
import { db } from "@/db";
import { recipeIngredients, recipes } from "@/db/schema.recipes";
import type { MenuDetail } from "@/lib/types/menu-types";
import type {
  MenuShoppingData,
  ShoppingIngredientRow,
  ShoppingLinkedRecipe,
  ShoppingRecipeData,
} from "@/lib/types/shopping-list-types";
import { servingsFactor } from "@/lib/utils/ingredient-scaling";
import { recipeIsVisibleTo } from "@/lib/utils/linked-recipes";
import { menuDishes } from "@/lib/utils/menus";
import { expandRecipe } from "@/lib/utils/shopping-expand";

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

// The dishes' ingredients, then the ingredients of any recipe they link to
// that the viewer can see, a level at a time
async function loadShoppingRecipeData(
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

// Every ingredient line of the menu's dishes, scaled to each dish's servings.
// A line that links to another recipe is replaced by that recipe's
// ingredients, one batch of it for each batch of the dish. The menu already
// hides dish recipes the viewer can't see.
export async function loadMenuShoppingData(
  menu: MenuDetail,
  viewerId: string,
): Promise<MenuShoppingData> {
  const dishes = menuDishes(menu.courses);
  const counted = dishes.filter((dish) => dish.recipeId && dish.recipeSlug);
  const recipeIds = [
    ...new Set(
      counted.flatMap((dish) => (dish.recipeId ? [dish.recipeId] : [])),
    ),
  ];
  const data = await loadShoppingRecipeData(recipeIds, viewerId);

  const sources = counted.flatMap((dish) =>
    dish.recipeId
      ? expandRecipe(dish.recipeId, data, {
          dishId: dish.id,
          dishTitle: dish.title,
          factor: servingsFactor(dish.recipeServings, dish.servings ?? 0),
        })
      : [],
  );

  return {
    sources,
    uncounted: dishes
      .filter((dish) => !dish.recipeSlug)
      .map((dish) => dish.title),
  };
}
