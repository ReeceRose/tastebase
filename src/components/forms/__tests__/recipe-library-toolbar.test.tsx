// @vitest-environment jsdom

import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecipeLibraryToolbar } from "@/components/forms/recipe-library-toolbar";
import { parseLibraryParams } from "@/lib/utils/library-params";

const replace = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

async function renderToolbar(query: string) {
  await act(async () => {
    render(
      <RecipeLibraryToolbar
        filters={parseLibraryParams(
          Object.fromEntries(new URLSearchParams(query)),
        )}
        facets={{
          members: [],
          cuisines: ["Italian"],
          sources: [],
          tags: ["weeknight"],
          lists: [],
        }}
        basePath="/recipes"
        currentUserId="me"
        total={Promise.resolve(11)}
      />,
    );
  });
}

describe("RecipeLibraryToolbar", () => {
  afterEach(cleanup);

  it("removes one filter and moves focus to the next", async () => {
    await renderToolbar("cuisine=Italian&tags=weeknight&sort=title");
    const active = screen.getByRole("list", { name: "Active filters" });
    await userEvent.click(
      within(active).getByRole("button", {
        name: "Remove cuisine filter: Italian",
      }),
    );
    expect(replace).toHaveBeenCalledWith("/recipes?tags=weeknight&sort=title", {
      scroll: false,
    });
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Remove tag filter: weeknight" }),
    );
  });

  it("clears the filters but not the search, and focuses the count", async () => {
    await renderToolbar("q=beans&cuisine=Italian&maxTime=30");
    await userEvent.click(
      screen.getByRole("button", { name: "Clear filters" }),
    );
    expect(replace).toHaveBeenCalledWith("/recipes?q=beans", { scroll: false });
    expect(document.activeElement?.textContent).toBe("11 recipes match");
  });

  it("counts the sheet's filters and shows how many recipes match", async () => {
    await renderToolbar("cuisine=Italian&maxTime=30");
    await userEvent.click(screen.getByRole("button", { name: "Filters · 1" }));
    const sheet = screen.getByRole("dialog", { name: "Filters" });
    expect(
      within(sheet).getByRole("combobox", { name: "Cuisine" }).textContent,
    ).toBe("Italian");
    await userEvent.click(within(sheet).getByRole("button", { name: "Clear" }));
    expect(replace).toHaveBeenCalledWith("/recipes?maxTime=30", {
      scroll: false,
    });
    await userEvent.click(
      within(sheet).getByRole("button", { name: "Show 11 recipes" }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
