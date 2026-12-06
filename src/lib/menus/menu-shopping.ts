import { asc, inArray } from "drizzle-orm";
import { db } from "@/db";
import { recipeIngredients } from "@/db/schema.recipes";
import type { MenuDetail } from "@/lib/types/menu-types";
import type {
  MenuShoppingData,
  ShoppingSource,
} from "@/lib/types/shopping-list-types";
import { servingsFactor } from "@/lib/utils/ingredient-scaling";
import { menuDishes } from "@/lib/utils/menus";

interface IngredientRow {
  id: string;
  recipeId: string;
  name: string;
  amount: string | null;
  unit: string | null;
  notes: string | null;
  isOptional: boolean;
}

async function loadIngredients(
  recipeIds: string[],
): Promise<Map<string, IngredientRow[]>> {
  const byRecipe = new Map<string, IngredientRow[]>();
  if (recipeIds.length === 0) return byRecipe;
  const rows = await db
    .select({
      id: recipeIngredients.id,
      recipeId: recipeIngredients.recipeId,
      name: recipeIngredients.name,
      amount: recipeIngredients.amount,
      unit: recipeIngredients.unit,
      notes: recipeIngredients.notes,
      isOptional: recipeIngredients.isOptional,
    })
    .from(recipeIngredients)
    .where(inArray(recipeIngredients.recipeId, recipeIds))
    .orderBy(asc(recipeIngredients.sortOrder));
  for (const row of rows) {
    const list = byRecipe.get(row.recipeId) ?? [];
    list.push(row);
    byRecipe.set(row.recipeId, list);
  }
  return byRecipe;
}

// Every ingredient line of the menu's dishes, scaled to each dish's servings.
// The menu already hides recipes the viewer can't see.
export async function loadMenuShoppingData(
  menu: MenuDetail,
): Promise<MenuShoppingData> {
  const dishes = menuDishes(menu.courses);
  const counted = dishes.filter((dish) => dish.recipeId && dish.recipeSlug);
  const recipeIds = [
    ...new Set(
      counted.flatMap((dish) => (dish.recipeId ? [dish.recipeId] : [])),
    ),
  ];
  const ingredients = await loadIngredients(recipeIds);

  const sources: ShoppingSource[] = counted.flatMap((dish) => {
    const factor = servingsFactor(dish.recipeServings, dish.servings ?? 0);
    return (ingredients.get(dish.recipeId ?? "") ?? []).map((row) => ({
      id: `${dish.id}-${row.id}`,
      dishId: dish.id,
      dishTitle: dish.title,
      name: row.name,
      amount: row.amount,
      unit: row.unit,
      notes: row.notes,
      isOptional: row.isOptional,
      factor,
    }));
  });

  return {
    sources,
    uncounted: dishes
      .filter((dish) => !dish.recipeSlug)
      .map((dish) => dish.title),
  };
}
