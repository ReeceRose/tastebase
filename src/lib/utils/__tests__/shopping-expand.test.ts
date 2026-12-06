import { describe, expect, it } from "vitest";
import type {
  ShoppingIngredientRow,
  ShoppingRecipeData,
} from "@/lib/types/shopping-list-types";
import { expandRecipe } from "@/lib/utils/shopping-expand";

function row(
  recipeId: string,
  name: string,
  linkedRecipeId: string | null = null,
): ShoppingIngredientRow {
  return {
    id: `${recipeId}-${name}`,
    recipeId,
    name,
    amount: "1",
    unit: "cup",
    notes: null,
    isOptional: false,
    linkedRecipeId,
  };
}

function data(
  rows: ShoppingIngredientRow[],
  linked: Record<string, string>,
  loaded: string[],
): ShoppingRecipeData {
  return {
    ingredients: new Map(
      loaded.map((id) => [id, rows.filter((item) => item.recipeId === id)]),
    ),
    linked: new Map(
      Object.entries(linked).map(([id, title]) => [id, { title }]),
    ),
  };
}

const dish = { dishId: "dish", dishTitle: "Arancini", factor: 2 };

describe("expandRecipe", () => {
  it("swaps a linked line for the linked recipe's ingredients", () => {
    const sources = expandRecipe(
      "arancini",
      data(
        [
          row("arancini", "arborio rice"),
          row("arancini", "arrabbiata sauce", "sauce"),
          row("sauce", "crushed tomatoes"),
          row("sauce", "garlic"),
        ],
        { sauce: "Arrabbiata sauce" },
        ["arancini", "sauce"],
      ),
      dish,
    );
    expect(sources.map((source) => [source.name, source.dishTitle])).toEqual([
      ["arborio rice", "Arancini"],
      ["crushed tomatoes", "Arancini › Arrabbiata sauce"],
      ["garlic", "Arancini › Arrabbiata sauce"],
    ]);
    expect(sources.every((source) => source.factor === 2)).toBe(true);
  });

  it("follows links inside linked recipes", () => {
    const sources = expandRecipe(
      "soup",
      data(
        [row("soup", "stock", "stock"), row("stock", "bones", "")],
        { stock: "Stock" },
        ["soup", "stock"],
      ),
      dish,
    );
    expect(sources.map((source) => source.dishTitle)).toEqual([
      "Arancini › Stock",
    ]);
  });

  it("keeps a line whose recipe the viewer can't see", () => {
    const sources = expandRecipe(
      "arancini",
      data([row("arancini", "arrabbiata sauce", "private")], {}, ["arancini"]),
      dish,
    );
    expect(sources.map((source) => source.name)).toEqual(["arrabbiata sauce"]);
  });

  it("stops at a loop", () => {
    const sources = expandRecipe(
      "a",
      data(
        [row("a", "b sauce", "b"), row("b", "a sauce", "a")],
        { a: "A", b: "B" },
        ["a", "b"],
      ),
      dish,
    );
    expect(sources.map((source) => source.name)).toEqual(["a sauce"]);
  });
});
