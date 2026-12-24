import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MenusGrid } from "@/components/lists/menus-grid";
import { RecipeLibraryResults } from "@/components/lists/recipe-library-results";
import { RecipeListsGrid } from "@/components/lists/recipe-lists-grid";
import { LibraryScope } from "@/lib/types";
import { parseLibraryParams } from "@/lib/utils/library-params";

vi.mock("@/lib/server-actions/library-actions", () => ({
  getLibraryPage: async () => ({
    recipes: [],
    total: 0,
    hasMore: false,
    error: "Your recipes didn't load.",
  }),
}));

vi.mock("@/lib/server-actions/menu-actions", () => ({
  getMenus: async () => ({ menus: [], error: "Your menus didn't load." }),
}));

vi.mock("@/lib/server-actions/recipe-list-actions", () => ({
  getFavouritesTile: async () => null,
  getRecipeLists: async () => ({ lists: [], error: null }),
}));

vi.mock("@/lib/utils/request-time-zone", () => ({
  getRequestTimeZone: async () => "UTC",
}));

vi.mock("@/components/modals/new-menu-button", () => ({
  NewMenuButton: () => null,
}));

describe("collections that didn't load", () => {
  it("shows the library's error, not an empty collection", async () => {
    const html = renderToStaticMarkup(
      await RecipeLibraryResults({
        filters: parseLibraryParams({}, LibraryScope.ALL),
        basePath: "/recipes",
        currentUserId: "user-1",
      }),
    );
    expect(html).toContain('role="alert"');
    expect(html).not.toContain("Your collection is empty");
  });

  it("shows the menus' error, not an empty state", async () => {
    const html = renderToStaticMarkup(await MenusGrid());
    expect(html).toContain('role="alert"');
    expect(html).not.toContain("No menus yet");
  });

  it("shows an error when only the favourites tile is missing", async () => {
    const html = renderToStaticMarkup(await RecipeListsGrid());
    expect(html).toContain('role="alert"');
    expect(html).not.toContain("Make a list for anything");
  });
});
