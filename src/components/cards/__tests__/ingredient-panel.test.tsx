// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IngredientPanel } from "@/components/cards/ingredient-panel";
import { MeasurementUnit } from "@/lib/types";
import type { RecipeIngredient } from "@/lib/types/recipe-types";

vi.mock("@/components/modals/recipe-shopping", () => ({
  RecipeShopping: () => null,
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const flour = {
  id: "flour",
  name: "flour",
  amount: "2",
  unit: "cups",
  groupName: null,
  notes: null,
  isOptional: false,
  sortOrder: 0,
} as RecipeIngredient;

function renderPanel() {
  render(
    <IngredientPanel
      recipeId="r1"
      recipeSlug="bread"
      recipeTitle="Bread"
      ingredients={[flour]}
      servings={4}
      preferredSystem={MeasurementUnit.IMPERIAL}
    />,
  );
}

describe("IngredientPanel", () => {
  beforeEach(() => window.history.replaceState(null, "", "/recipes/bread"));
  afterEach(cleanup);

  it("keeps servings and units in the address without adding history", async () => {
    const user = userEvent.setup();
    renderPanel();
    const entries = window.history.length;

    await user.click(screen.getByRole("button", { name: "More servings" }));
    await user.click(screen.getByRole("button", { name: "More servings" }));
    await user.click(screen.getByRole("radio", { name: "Metric" }));

    expect(window.location.search).toBe("?servings=6&units=metric");
    expect(window.history.length).toBe(entries);
    expect(screen.getByRole("note")).toHaveTextContent(
      "Scaled from 4 to 6 servings.",
    );

    await user.click(screen.getByRole("button", { name: "Back to 4" }));
    await user.click(screen.getByRole("radio", { name: "Imperial" }));
    expect(window.location.search).toBe("");
  });

  it("opens at the servings in the address", () => {
    window.history.replaceState(null, "", "/recipes/bread?servings=8");
    renderPanel();
    expect(screen.getByText("Serves 8")).toBeVisible();
    expect(screen.getByText("4 cups")).toBeVisible();
  });

  it("ignores servings that make no sense", () => {
    window.history.replaceState(null, "", "/recipes/bread?servings=9999");
    renderPanel();
    expect(screen.getByText("Serves 4")).toBeVisible();
  });
});
