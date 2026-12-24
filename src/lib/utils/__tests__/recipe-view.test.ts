import { describe, expect, it } from "vitest";
import { MeasurementUnit } from "@/lib/types";
import {
  cookModeHref,
  parseRecipeView,
  parseServingsParam,
  recipeViewHref,
  withRecipeView,
} from "@/lib/utils/recipe-view";

describe("recipe view parameters", () => {
  it.each([
    ["8", 8],
    ["500", 500],
    ["501", null],
    ["0", null],
    ["-2", null],
    ["2.5", null],
    ["8abc", null],
    ["", null],
    [null, null],
  ])("reads servings %j as %j", (value, expected) => {
    expect(parseServingsParam(value)).toBe(expected);
  });

  it("ignores units it doesn't know", () => {
    expect(parseRecipeView("?units=stone&servings=6")).toEqual({
      servings: 6,
      units: null,
    });
  });

  it("carries the choice into cook mode and back", () => {
    const view = { servings: 8, units: MeasurementUnit.METRIC };
    const cook = cookModeHref("ragu", view);
    expect(cook).toBe("/recipes/ragu/cook?servings=8&units=metric");
    expect(parseRecipeView(cook.split("?")[1])).toEqual(view);
    expect(recipeViewHref("ragu", { servings: null, units: null })).toBe(
      "/recipes/ragu",
    );
  });

  it("keeps other parameters and drops cleared ones", () => {
    expect(
      withRecipeView("?log=1&servings=8", { servings: null, units: null }),
    ).toBe("?log=1");
  });
});
