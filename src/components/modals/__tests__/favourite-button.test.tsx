// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FavouriteButton } from "@/components/modals/favourite-button";
import { ShortcutHandlersContext } from "@/hooks/use-shortcut-action";
import { setFavourite } from "@/lib/server-actions/recipe-favorites-actions";
import { KeyboardShortcutAction, NavCountKey } from "@/lib/types";

const adjustCount = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));
vi.mock("@/lib/server-actions/recipe-favorites-actions", () => ({
  setFavourite: vi.fn(),
}));
vi.mock("@/components/navigation/nav-counts-provider", () => ({
  useNavCounts: () => ({ adjustCount }),
}));

const heart = () => screen.getByRole("button", { name: "Favourite" });
const failed = { success: false, error: "No" };

describe("FavouriteButton", () => {
  beforeEach(() => {
    vi.mocked(setFavourite).mockReset();
  });
  afterEach(cleanup);

  it("shows the change at once and keeps it when it saves", async () => {
    vi.mocked(setFavourite).mockResolvedValue({ success: true });
    render(<FavouriteButton recipeId="r1" initialIsFavourite={false} />);
    fireEvent.click(heart());
    expect(heart()).toHaveAttribute("aria-pressed", "true");
    await act(async () => {});
    expect(setFavourite).toHaveBeenCalledWith("r1", true);
    expect(heart()).toHaveAttribute("aria-pressed", "true");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("goes back and says so when it fails", async () => {
    vi.mocked(setFavourite).mockResolvedValue(failed);
    render(<FavouriteButton recipeId="r1" initialIsFavourite={false} />);
    fireEvent.click(heart());
    await act(async () => {});
    expect(heart()).toHaveAttribute("aria-pressed", "false");
    expect(toast.error).toHaveBeenCalledOnce();
    expect(adjustCount.mock.calls).toEqual([
      [NavCountKey.FAVOURITES, 1],
      [NavCountKey.FAVOURITES, -1],
    ]);
  });

  it("goes back to what was saved after quick taps that all fail", async () => {
    vi.mocked(setFavourite).mockRejectedValue(new Error("offline"));
    render(<FavouriteButton recipeId="r1" initialIsFavourite={false} />);
    fireEvent.click(heart());
    fireEvent.click(heart());
    await act(async () => {});
    expect(heart()).toHaveAttribute("aria-pressed", "false");
  });

  it("answers the keyboard shortcut", async () => {
    vi.mocked(setFavourite).mockResolvedValue({ success: true });
    const handlers = new Map<KeyboardShortcutAction, () => void>();
    render(
      <ShortcutHandlersContext value={handlers}>
        <FavouriteButton recipeId="r1" initialIsFavourite />
      </ShortcutHandlersContext>,
    );
    await act(async () =>
      handlers.get(KeyboardShortcutAction.FAVOURITE_RECIPE)?.(),
    );
    expect(setFavourite).toHaveBeenCalledWith("r1", false);
  });
});
