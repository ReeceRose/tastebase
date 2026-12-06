import { describe, expect, it } from "vitest";
import { MeasurementUnit } from "@/lib/types";
import type { ShoppingSource } from "@/lib/types/shopping-list-types";
import {
  buildShoppingList,
  combineShoppingRows,
  EMPTY_SHOPPING_EDITS,
  recipeShoppingSubtitle,
  removeShoppingRows,
  restoreShoppingRow,
  scaleShoppingSources,
  separateShoppingRow,
  shoppingListText,
} from "@/lib/utils/shopping-list";
import { shoppingTotal } from "@/lib/utils/shopping-totals";

const METRIC = MeasurementUnit.METRIC;
const IMPERIAL = MeasurementUnit.IMPERIAL;

function source(
  name: string,
  amount: string | null,
  unit: string | null,
  extra: Partial<ShoppingSource> = {},
): ShoppingSource {
  return {
    id: `${name}-${amount}-${unit}`,
    dishId: "dish",
    dishTitle: "Dish",
    name,
    amount,
    unit,
    notes: null,
    isOptional: false,
    factor: 1,
    ...extra,
  };
}

describe("shoppingTotal", () => {
  it("adds the same unit without converting it", () => {
    expect(
      shoppingTotal(
        [source("butter", "2", "tbsp"), source("butter", "1", "tbsp")],
        IMPERIAL,
      ),
    ).toBe("3 tbsp");
  });

  it("converts mixed volumes to one unit", () => {
    expect(
      shoppingTotal(
        [
          source("neutral oil", "225", "ml"),
          source("neutral oil", "2/3", "cup"),
        ],
        METRIC,
      ),
    ).toBe("392 ml");
  });

  it("turns cups into weight when the ingredient's density is known", () => {
    const total = shoppingTotal(
      [source("flour", "1", "cup"), source("flour", "100", "g")],
      METRIC,
    );
    expect(total).toMatch(/^\d+ g$/);
  });

  it("keeps weight and volume apart when they can't be joined", () => {
    expect(
      shoppingTotal(
        [
          source("chipotle paste", "7", "g"),
          source("chipotle paste", "1", "tsp"),
        ],
        METRIC,
      ),
    ).toBe("7 g + 1 tsp");
  });

  it("adds counts by their unit", () => {
    expect(
      shoppingTotal(
        [
          source("garlic", "2", "cloves"),
          source("garlic", "3", "cloves"),
          source("garlic", "1", "head"),
        ],
        METRIC,
      ),
    ).toBe("5 cloves + 1 head");
  });

  it("adds bare counts", () => {
    expect(
      shoppingTotal(
        [source("eggs", "2", null), source("eggs", "3", null)],
        METRIC,
      ),
    ).toBe("5");
  });

  it("scales by each dish's servings", () => {
    expect(
      shoppingTotal([source("eggs", "2", null, { factor: 1.5 })], METRIC),
    ).toBe("3");
  });

  it("keeps amounts it can't read", () => {
    expect(
      shoppingTotal(
        [source("salt", "1", "tsp"), source("salt", "a pinch", null)],
        IMPERIAL,
      ),
    ).toBe("1 tsp + a pinch");
  });

  it("shows large metric amounts in kilograms and litres", () => {
    expect(
      shoppingTotal(
        [source("flour", "800", "g"), source("flour", "0.5", "kg")],
        METRIC,
      ),
    ).toBe("1.3 kg");
    expect(
      shoppingTotal(
        [source("stock", "750", "ml"), source("stock", "1", "l")],
        METRIC,
      ),
    ).toBe("1.75 l");
  });

  it("picks a sensible imperial unit", () => {
    expect(
      shoppingTotal(
        [source("milk", "1", "tbsp"), source("milk", "1", "cup")],
        IMPERIAL,
      ),
    ).toBe("1 cup");
    expect(
      shoppingTotal(
        [source("beef", "12", "oz"), source("beef", "1", "lb")],
        IMPERIAL,
      ),
    ).toBe("1 ¾ lb");
  });

  it("finds what a count is of when the unit is a size", () => {
    expect(
      shoppingTotal(
        [
          source("garlic cloves", "1 1/2", null),
          source("cloves garlic, minced", "3", "medium"),
        ],
        METRIC,
      ),
    ).toBe("5 cloves");
  });

  it("rounds counts up to whole things", () => {
    expect(shoppingTotal([source("egg yolks", "5 1/3", null)], METRIC)).toBe(
      "6",
    );
    expect(shoppingTotal([source("lemon", "1/2", null)], METRIC)).toBe(
      "1 lemon",
    );
  });

  it("shows one dish's amount the way the recipe page does", () => {
    expect(
      shoppingTotal(
        [source("mascarpone (10 2/3 ounces)", "1 1/3", "cups")],
        IMPERIAL,
      ),
    ).toBe("1 ⅓ cups");
  });

  it("reads a unit an older import left in the name", () => {
    expect(
      shoppingTotal(
        [
          source("packed cups fresh basil leaves", "4", null),
          source("basil", "1", "cup"),
        ],
        IMPERIAL,
      ),
    ).toBe("5 cups");
  });

  it("counts the fruit behind juice of a lemon", () => {
    expect(
      shoppingTotal(
        [
          source("juice of 1 lemon", null, null),
          source("juice of ½ lemon", null, null),
          source("lemon juice", "375", "ml"),
        ],
        METRIC,
      ),
    ).toBe("375 ml + 2 lemons");
    expect(
      shoppingTotal([source("zest of an orange", null, null)], METRIC),
    ).toBe("1 orange");
  });

  it("adds grams when the dishes show grams", () => {
    expect(
      shoppingTotal(
        [
          source("all-purpose flour (40 g)", "1/3", "cup"),
          source("all-purpose flour (120 g)", "1", "cup"),
        ],
        METRIC,
      ),
    ).toBe("160 g");
  });

  it("is empty when nothing has an amount", () => {
    expect(shoppingTotal([source("salt", null, null)], METRIC)).toBe("");
  });
});

describe("buildShoppingList", () => {
  const sources = [
    source("neutral oil", "225", "ml", { dishTitle: "Ham" }),
    source("neutral oil such as vegetable or canola", "2/3", "cup", {
      dishTitle: "Focaccia",
    }),
    source("dried oregano", "1", "tsp", { dishTitle: "Ham" }),
    source("oregano", "0.4", "g", { dishTitle: "Focaccia" }),
    source("olive oil", "3", "tbsp", { dishTitle: "Focaccia" }),
    source("eggs", "2", null, { dishTitle: "Brownies" }),
  ];

  it("combines like ingredients and sorts by name", () => {
    const list = buildShoppingList(sources, EMPTY_SHOPPING_EDITS, METRIC);
    expect(list.rows.map((row) => row.label)).toEqual([
      "Eggs",
      "Neutral oil",
      "Olive oil",
      "Oregano",
    ]);
    const oil = list.rows.find((row) => row.label === "Neutral oil");
    expect(oil?.parts.map((part) => part.dishTitle)).toEqual([
      "Ham",
      "Focaccia",
    ]);
  });

  it("applies the owner's combines and removals", () => {
    let edits = combineShoppingRows(EMPTY_SHOPPING_EDITS, [
      "neutral oil",
      "olive oil",
    ]);
    edits = removeShoppingRows(edits, ["egg"]);
    const list = buildShoppingList(sources, edits, METRIC);
    expect(list.rows.map((row) => row.label)).toEqual([
      "Neutral oil",
      "Oregano",
    ]);
    expect(list.rows[0].mergedKeys).toEqual(["olive oil"]);
    expect(list.rows[0].parts).toHaveLength(3);
    expect(list.removed.map((row) => row.label)).toEqual(["Eggs"]);
  });

  it("separates and restores rows", () => {
    let edits = combineShoppingRows(EMPTY_SHOPPING_EDITS, [
      "neutral oil",
      "olive oil",
    ]);
    edits = removeShoppingRows(edits, ["egg"]);
    edits = separateShoppingRow(edits, "neutral oil");
    edits = restoreShoppingRow(edits, "egg");
    expect(edits).toEqual(EMPTY_SHOPPING_EDITS);
  });

  it("follows rows combined into rows that were later combined", () => {
    let edits = combineShoppingRows(EMPTY_SHOPPING_EDITS, [
      "olive oil",
      "oregano",
    ]);
    edits = combineShoppingRows(edits, ["neutral oil", "olive oil"]);
    expect(edits.merges).toEqual({
      oregano: "neutral oil",
      "olive oil": "neutral oil",
    });
    const list = buildShoppingList(sources, edits, METRIC);
    expect(list.rows.map((row) => row.label)).toEqual(["Eggs", "Neutral oil"]);
  });

  it("ignores edits for ingredients no longer on the menu", () => {
    const edits = combineShoppingRows(EMPTY_SHOPPING_EDITS, [
      "saffron",
      "olive oil",
    ]);
    const list = buildShoppingList(sources, edits, METRIC);
    expect(list.rows.map((row) => row.label)).toContain("Olive oil");
  });

  it("writes a plain-text list", () => {
    const list = buildShoppingList(
      [source("eggs", "2", null), source("salt", null, null)],
      EMPTY_SHOPPING_EDITS,
      METRIC,
    );
    expect(shoppingListText("Christmas Dinner", list)).toBe(
      "Christmas Dinner: shopping list\n\n- Eggs: 2\n- Salt",
    );
  });
});

describe("scaleShoppingSources", () => {
  it("multiplies each line's factor by the servings factor", () => {
    const scaled = scaleShoppingSources(
      [source("flour", "100", "g"), source("salt", "1", "tsp", { factor: 2 })],
      1.5,
    );
    expect(scaled.map((line) => line.factor)).toEqual([1.5, 3]);
    const list = buildShoppingList(scaled, EMPTY_SHOPPING_EDITS, METRIC);
    expect(list.rows.find((row) => row.label === "Flour")?.total).toBe("150 g");
  });
});

describe("recipeShoppingSubtitle", () => {
  it("names the servings, or nothing when the recipe has none", () => {
    expect(recipeShoppingSubtitle(6)).toBe("6 servings");
    expect(recipeShoppingSubtitle(1)).toBe("1 serving");
    expect(recipeShoppingSubtitle(null)).toBe("");
  });
});
