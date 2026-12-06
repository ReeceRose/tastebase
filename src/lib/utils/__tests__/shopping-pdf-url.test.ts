import { describe, expect, it } from "vitest";
import { MeasurementUnit, PaperSize, ShoppingPdfStyle } from "@/lib/types";
import {
  DEFAULT_SHOPPING_PDF_CHOICES,
  recipeShoppingPdfUrl,
} from "@/lib/utils/shopping-pdf-url";
import {
  recipeShoppingPdfQuerySchema,
  shoppingChoicesFromQuery,
} from "@/lib/validations/shopping-pdf-schemas";

function queryOf(url: string) {
  return Object.fromEntries(new URL(url, "http://local").searchParams);
}

describe("recipeShoppingPdfUrl", () => {
  it("round-trips the choices, servings and units through the route schema", () => {
    const choices = {
      ...DEFAULT_SHOPPING_PDF_CHOICES,
      paper: PaperSize.A4,
      listStyle: ShoppingPdfStyle.SIMPLE,
      twoColumns: false,
      showDishes: false,
    };
    const url = recipeShoppingPdfUrl(
      "pad thai",
      8,
      MeasurementUnit.IMPERIAL,
      choices,
      true,
    );
    expect(url.startsWith("/api/recipe-shopping-pdf/pad%20thai?")).toBe(true);
    const parsed = recipeShoppingPdfQuerySchema.parse(queryOf(url));
    expect(shoppingChoicesFromQuery(parsed)).toEqual(choices);
    expect(parsed.servings).toBe(8);
    expect(parsed.units).toBe(MeasurementUnit.IMPERIAL);
    expect(parsed.download).toBe(true);
  });

  it("leaves servings out for a recipe without any", () => {
    const url = recipeShoppingPdfUrl(
      "toast",
      null,
      MeasurementUnit.METRIC,
      DEFAULT_SHOPPING_PDF_CHOICES,
      false,
    );
    expect(
      recipeShoppingPdfQuerySchema.parse(queryOf(url)).servings,
    ).toBeNull();
  });
});
