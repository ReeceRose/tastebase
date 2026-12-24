// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecipeAddMenu } from "@/components/modals/recipe-add-menu";
import { addRecipeToMenu } from "@/lib/server-actions/recipe-menu-actions";
import { MenuCourseKind, RecipeSwatch } from "@/lib/types";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/server-actions/menu-actions", () => ({ createMenu: vi.fn() }));
vi.mock("@/lib/server-actions/recipe-list-actions", () => ({
  createRecipeList: vi.fn(),
  setRecipeInList: vi.fn(),
}));
vi.mock("@/lib/server-actions/recipe-menu-actions", () => ({
  addRecipeToMenu: vi.fn(),
}));

const christmas = {
  id: "m1",
  slug: "christmas",
  title: "Christmas dinner",
  eventDate: "2026-12-25",
  swatch: RecipeSwatch.TOMATO,
  coursesWithRecipe: [],
};

async function openCourses() {
  const user = userEvent.setup();
  render(
    <RecipeAddMenu
      recipeId="r1"
      initialLists={[]}
      menuOptions={{ menus: [christmas], error: null }}
    />,
  );
  await user.click(screen.getByRole("button", { name: "Add to…" }));
  await user.click(screen.getByRole("menuitem", { name: /Christmas dinner/ }));
  await user.click(await screen.findByRole("button", { name: "Mains" }));
  return user;
}

describe("RecipeAddMenu", () => {
  afterEach(cleanup);

  it("adds to the chosen course and links to the menu", async () => {
    vi.mocked(addRecipeToMenu).mockResolvedValue({ success: true, data: null });
    const user = await openCourses();
    expect(addRecipeToMenu).toHaveBeenCalledWith(
      "r1",
      "m1",
      MenuCourseKind.MAIN,
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(toast.success).toHaveBeenCalledWith(
      "Added to Christmas dinner, under Mains",
      expect.objectContaining({
        action: expect.objectContaining({ label: "Open menu" }),
      }),
    );
    await user.click(screen.getByRole("button", { name: "Add to…" }));
    expect(
      screen.getByRole("menuitem", { name: /Christmas dinner\s*Mains/ }),
    ).toBeVisible();
  });

  it("stays open with an error when it fails", async () => {
    vi.mocked(addRecipeToMenu).mockResolvedValue({
      success: false,
      error: "No room",
    });
    await openCourses();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("No room"));
    expect(screen.getByRole("dialog")).toBeVisible();
  });
});
