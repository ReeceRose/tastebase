// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MenuShoppingView } from "@/components/layout/menu-shopping-view";
import { RecipeShoppingView } from "@/components/layout/recipe-shopping-view";
import { MeasurementUnit, MenuPrintTheme } from "@/lib/types";
import type { ShoppingSource } from "@/lib/types/shopping-list-types";
import { EMPTY_SHOPPING_EDITS } from "@/lib/utils/shopping-list";

const { push, reachable } = vi.hoisted(() => ({
  push: vi.fn(),
  reachable: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/utils/server-reachable", () => ({ serverReachable: reachable }));
vi.mock("@/lib/server-actions/menu-shopping-actions", () => ({
  saveShoppingListEdits: vi.fn(async () => ({ success: true, data: null })),
}));

const KEY = "tastebase:shopping:recipe:r1";

function source(name: string, amount: string): ShoppingSource {
  return {
    id: name,
    dishId: "r1",
    dishTitle: "",
    name,
    amount,
    unit: null,
    notes: null,
    isOptional: false,
    factor: 1,
  };
}

const data = {
  sources: [source("limes", "2"), source("onions", "3")],
  uncounted: [],
};

function shop(chosenServings: number | null = null) {
  return render(
    <RecipeShoppingView
      shopping={{
        recipe: {
          id: "r1",
          slug: "chili",
          title: "Chili",
          servings: 4,
          authorName: "Ree",
        },
        data,
      }}
      chosenServings={chosenServings}
      system={MeasurementUnit.METRIC}
      backHref="/recipes/chili"
    />,
  );
}

function shopMenu(isOwner: boolean) {
  return render(
    <MenuShoppingView
      shopping={{
        menu: {
          id: "m1",
          slug: "xmas",
          title: "Christmas",
          eventDate: "2026-12-25",
          printTheme: MenuPrintTheme.MARKET,
          shoppingEdits: EMPTY_SHOPPING_EDITS,
          isOwner,
        },
        data,
      }}
      system={MeasurementUnit.METRIC}
    />,
  );
}

const box = (name: RegExp) => screen.getByRole("checkbox", { name });
const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("ShoppingView", () => {
  beforeEach(() => {
    window.localStorage.clear();
    reachable.mockResolvedValue(true);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("moves a ticked row to the basket and remembers it after a reload", () => {
    const page = shop();
    fireEvent.click(box(/onions/i));
    expect(screen.getByText("1 of 2 in the basket")).toBeVisible();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuetext",
      "1 of 2 in the basket",
    );
    expect(box(/limes/i)).toHaveFocus();

    page.unmount();
    shop();
    const basket = screen.getByRole("region", { name: "In the basket" });
    expect(within(basket).getByRole("checkbox")).toBeChecked();

    fireEvent.click(box(/onions/i));
    expect(screen.getByText("0 of 2 in the basket")).toBeVisible();
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });

  it("asks for more when the servings go up", () => {
    shop().unmount();
    const page = shop();
    fireEvent.click(box(/onions/i));
    page.unmount();

    shop(8);
    expect(screen.getByText("0 of 2 in the basket")).toBeVisible();
    expect(screen.getByText("You ticked 3. It's 6 now.")).toBeVisible();
  });

  it("says so when the browser won't save ticks", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    shop();
    fireEvent.click(box(/onions/i));
    expect(screen.getByText("1 of 2 in the basket")).toBeVisible();
    expect(screen.getByText(/isn't saving ticks/)).toBeVisible();
  });

  it("stays open with its ticks when the server is out of reach", async () => {
    reachable.mockResolvedValue(false);
    shop();
    fireEvent.click(box(/onions/i));
    fireEvent.click(box(/limes/i));
    press("Done shopping");
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByText("2 of 2 in the basket")).toBeVisible();
    expect(window.localStorage.getItem(KEY)).not.toBeNull();
  });

  it("clears the ticks when everything was bought", async () => {
    shop();
    fireEvent.click(box(/onions/i));
    fireEvent.click(box(/limes/i));
    press("Done shopping");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/recipes/chili"));
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });

  it("can keep ticks when something is left", async () => {
    shop();
    fireEvent.click(box(/onions/i));
    press("Done shopping");
    expect(screen.getByText("1 item isn't ticked yet")).toBeVisible();
    press("Keep ticks for later");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/recipes/chili"));
    expect(window.localStorage.getItem(KEY)).not.toBeNull();
  });

  it("keeps list editing apart from ticking, for the owner only", () => {
    shopMenu(false);
    expect(screen.queryByRole("button", { name: "Edit list" })).toBeNull();
    cleanup();

    shopMenu(true);
    fireEvent.click(box(/onions/i));
    press("Edit list");
    fireEvent.click(screen.getByRole("checkbox", { name: /select limes/i }));
    press("Remove");
    press("Back to shopping");
    expect(screen.getByText("1 of 1 in the basket")).toBeVisible();
  });
});
