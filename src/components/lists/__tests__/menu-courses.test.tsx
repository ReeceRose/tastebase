// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MenuCourses } from "@/components/lists/menu-courses";
import { removeMenuCourse } from "@/lib/server-actions/menu-item-actions";
import { MenuCourseKind, RecipeSwatch } from "@/lib/types";
import type { MenuDetail, MenuDish } from "@/lib/types/menu-types";

vi.mock("@/lib/server-actions/menu-item-actions", () => ({
  addMenuCourse: vi.fn(),
  removeMenuCourse: vi.fn(async () => ({ success: true, data: null })),
  setCourseServeTime: vi.fn(),
}));
vi.mock("@/components/modals/menu-dish-dialog", () => ({
  MenuDishDialog: () => null,
}));

const dish: MenuDish = {
  id: "d1",
  courseId: "c1",
  recipeId: "r1",
  recipeSlug: "roast",
  recipeServings: 4,
  swatch: RecipeSwatch.LEEK,
  title: "Roast",
  description: null,
  servings: 10,
  steps: [],
};

function menuWith(dishes: MenuDish[]): MenuDetail {
  return {
    id: "m1",
    isOwner: true,
    guestCount: 10,
    courses: [
      {
        id: "c1",
        kind: MenuCourseKind.MAIN,
        label: null,
        serveTime: null,
        dishes,
      },
    ],
  } as MenuDetail;
}

const removeButton = () => screen.getByRole("button", { name: /^Remove / });

describe("MenuCourses", () => {
  afterEach(cleanup);

  it("asks before removing a course that has dishes", async () => {
    const user = userEvent.setup();
    render(<MenuCourses menu={menuWith([dish])} />);

    await user.click(removeButton());
    expect(removeMenuCourse).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Keep it" }));
    expect(removeMenuCourse).not.toHaveBeenCalled();

    await user.click(removeButton());
    await user.click(screen.getByRole("button", { name: "Remove course" }));
    expect(removeMenuCourse).toHaveBeenCalledWith("c1");
  });

  it("removes an empty course straight away", async () => {
    const user = userEvent.setup();
    render(<MenuCourses menu={menuWith([])} />);
    await user.click(removeButton());
    expect(removeMenuCourse).toHaveBeenCalledWith("c1");
  });

  it("opens the recipe at the dish's servings", () => {
    render(<MenuCourses menu={menuWith([dish])} />);
    expect(screen.getByRole("link", { name: "Roast" })).toHaveAttribute(
      "href",
      "/recipes/roast?servings=10",
    );
  });
});
