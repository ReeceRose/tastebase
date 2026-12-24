// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GlobalSearchModal } from "@/components/modals/global-search-modal";
import { performGlobalSearch } from "@/lib/server-actions/global-search-actions";
import { RecipeSwatch } from "@/lib/types";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/server-actions/global-search-actions", () => ({
  performGlobalSearch: vi.fn(),
}));
vi.mock("@/lib/server-actions/search-history-actions", () => ({
  clearSearchHistory: vi.fn(),
  getSearchHistory: vi.fn(async () => ({ success: true, data: [] })),
  recordSearchQuery: vi.fn(async () => ({ success: true })),
}));

const christmas = {
  id: "xmas",
  slug: "christmas-dinner",
  title: "Christmas dinner",
  eventDate: "2026-12-25",
  swatch: RecipeSwatch.TOMATO,
  ownerId: "sam",
  ownerName: "Sam",
  titleMatch: true,
  matchedDish: null,
};
const nothing = {
  success: true,
  recipes: [],
  menus: [],
  total: 0,
  error: null,
};

function type(value: string) {
  render(<GlobalSearchModal isOpen onClose={() => {}} userId="sam" />);
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value } });
  return input;
}

describe("GlobalSearchModal", () => {
  beforeEach(() => {
    push.mockClear();
    vi.mocked(performGlobalSearch).mockResolvedValue(nothing);
  });
  afterEach(cleanup);

  it("shows a matching menu and opens it with Enter", async () => {
    vi.mocked(performGlobalSearch).mockResolvedValue({
      ...nothing,
      menus: [christmas],
    });
    const input = type("christmas");
    const link = await screen.findByRole("link", { name: /Christmas dinner/ });
    expect(link.getAttribute("href")).toBe("/menus/christmas-dinner");

    fireEvent.keyDown(input, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/menus/christmas-dinner");
  });

  it("offers a page by name", async () => {
    type("menus");
    const link = await screen.findByRole("link", { name: "Menus" });
    await waitFor(() => expect(screen.getByText("Go to")).toBeTruthy());
    expect(link.getAttribute("href")).toBe("/menus");
  });

  it("says when search failed instead of claiming nothing matches", async () => {
    vi.mocked(performGlobalSearch).mockResolvedValue({
      ...nothing,
      success: false,
      error: "Search didn't load. Try again.",
    });
    type("soup");
    expect((await screen.findByRole("alert")).textContent).toContain(
      "didn't load",
    );
    expect(screen.queryByText(/Nothing matches/)).toBeNull();
  });
});
