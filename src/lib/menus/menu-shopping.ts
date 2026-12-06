import { loadShoppingRecipeData } from "@/lib/shopping/shopping-recipe-data";
import type { MenuDetail } from "@/lib/types/menu-types";
import type { ShoppingData } from "@/lib/types/shopping-list-types";
import { servingsFactor } from "@/lib/utils/ingredient-scaling";
import { menuDishes } from "@/lib/utils/menus";
import { expandRecipe } from "@/lib/utils/shopping-expand";

// Every ingredient line of the menu's dishes, scaled to each dish's servings.
// A line that links to another recipe is replaced by that recipe's
// ingredients, one batch of it for each batch of the dish. The menu already
// hides dish recipes the viewer can't see.
export async function loadMenuShoppingData(
  menu: MenuDetail,
  viewerId: string,
): Promise<ShoppingData> {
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
