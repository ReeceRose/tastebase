// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecipeHouseFeed } from "@/components/lists/recipe-house-feed";
import { setRecipeNotePinned } from "@/lib/server-actions/recipe-note-actions";
import { HouseFeedKind } from "@/lib/types";
import type { RecipeNoteWithAuthor } from "@/lib/types/recipe-types";

vi.mock("@/lib/server-actions/recipe-note-actions", () => ({
  addRecipeNote: vi.fn(),
  updateRecipeNote: vi.fn(),
  deleteRecipeNote: vi.fn(),
  setRecipeNotePinned: vi.fn(async () => ({ success: true })),
}));
vi.mock("@/components/forms/journal-entry-form", () => ({
  JournalEntryForm: () => <p>Journal form</p>,
}));
vi.mock("@/lib/server-actions/journal-actions", () => ({
  deleteJournalEntry: vi.fn(),
}));
vi.mock("@/components/forms/note-templates", () => ({
  NoteTemplates: () => null,
}));

const tip: RecipeNoteWithAuthor = {
  id: "n1",
  recipeId: "r1",
  userId: "priya",
  authorName: "Priya",
  content: "Half the chili",
  rating: null,
  isPrivate: false,
  isPinned: false,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function renderFeed(options: {
  canPin?: boolean;
  openComposer?: boolean;
  error?: string;
}) {
  render(
    <RecipeHouseFeed
      recipe={{ id: "r1", slug: "chili", title: "Chili" }}
      feed={{
        items: [{ kind: HouseFeedKind.NOTE, day: "2026-03-01", note: tip }],
        page: 1,
        hasMore: true,
        error: options.error ?? null,
      }}
      cooks={{ count: 9, people: 3, lastCookedAt: null, lastCookedBy: null }}
      history={{ count: 0, firstAt: null, lastAt: null, ratings: [] }}
      currentUserId="sam"
      canPin={options.canPin ?? false}
      openComposer={options.openComposer ?? false}
    />,
  );
}

describe("RecipeHouseFeed", () => {
  afterEach(cleanup);

  it("offers both ways to add yours", async () => {
    const user = userEvent.setup();
    renderFeed({});
    expect(screen.getByText("Cooked 9 times by 3 of you")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Add yours" }));
    await user.click(screen.getByRole("menuitem", { name: /Just a note/ }));
    const field = await screen.findByLabelText("Your note");
    await waitFor(() => expect(field).toHaveFocus());

    await user.click(screen.getByRole("button", { name: "Add yours" }));
    await user.click(screen.getByRole("menuitem", { name: /I made it/ }));
    expect(await screen.findByText("Journal form")).toBeVisible();
  });

  it("opens the log form from its link", () => {
    renderFeed({ openComposer: true });
    expect(screen.getByText("Journal form")).toBeVisible();
  });

  it("lets only the recipe's owner pin someone's note", async () => {
    renderFeed({});
    expect(screen.queryByRole("button", { name: "Note options" })).toBeNull();
    cleanup();

    const user = userEvent.setup();
    renderFeed({ canPin: true });
    await user.click(screen.getByRole("button", { name: "Note options" }));
    expect(screen.queryByRole("menuitem", { name: "Edit note" })).toBeNull();
    await user.click(screen.getByRole("menuitem", { name: "Pin to the top" }));
    expect(setRecipeNotePinned).toHaveBeenCalledWith("n1", true);
  });

  it("keeps notes on screen when the cook log fails, and links to older ones", () => {
    renderFeed({ error: "The cook log didn't load." });
    expect(screen.getByRole("alert")).toBeVisible();
    expect(screen.getByText("Half the chili")).toBeVisible();
    expect(screen.getByRole("link", { name: "Show older" })).toHaveAttribute(
      "href",
      "/test-path?feed=2",
    );
  });
});
