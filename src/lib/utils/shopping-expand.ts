import type {
  ShoppingDish,
  ShoppingRecipeData,
  ShoppingSource,
} from "@/lib/types/shopping-list-types";

function expandRows(
  recipeId: string,
  path: string,
  trail: string[],
  data: ShoppingRecipeData,
  dish: ShoppingDish,
): ShoppingSource[] {
  const rows = data.ingredients.get(recipeId) ?? [];
  return rows.flatMap((row) => {
    const linkId = row.linkedRecipeId;
    const link = linkId ? data.linked.get(linkId) : null;
    if (
      linkId &&
      link &&
      !trail.includes(linkId) &&
      data.ingredients.has(linkId)
    ) {
      return expandRows(
        linkId,
        `${path} › ${link.title}`,
        [...trail, linkId],
        data,
        dish,
      );
    }
    return [
      {
        id: `${dish.dishId}-${row.id}`,
        dishId: dish.dishId,
        dishTitle: path,
        name: row.name,
        amount: row.amount,
        unit: row.unit,
        notes: row.notes,
        isOptional: row.isOptional,
        factor: dish.factor,
      },
    ];
  });
}

// A dish's ingredient lines, with each line that links to another recipe
// replaced by that recipe's lines: one batch of it per batch of the dish. A
// link the viewer can't see, or one that loops back, stays as written.
export function expandRecipe(
  recipeId: string,
  data: ShoppingRecipeData,
  dish: ShoppingDish,
): ShoppingSource[] {
  return expandRows(recipeId, dish.dishTitle, [recipeId], data, dish);
}
