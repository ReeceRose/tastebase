// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MobileTabBar } from "@/components/navigation/mobile-tab-bar";
import { BROWSE_NAV, PRIMARY_NAV } from "@/components/navigation/nav-items";

const location = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => location.pathname,
}));

vi.mock("@/lib/server-actions/household-actions", () => ({
  getNavCounts: vi.fn(),
}));

const counts = Promise.resolve({ recipes: 12, favourites: 3 });

async function openBrowse() {
  render(<MobileTabBar counts={counts} />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Browse" }));
  });
  return screen.getByRole("navigation", { name: "All pages" });
}

describe("MobileTabBar", () => {
  beforeEach(() => {
    location.pathname = "/";
  });
  afterEach(cleanup);

  it("reaches every page in the sidebar, plus settings", async () => {
    const pages = await openBrowse();
    const hrefs = within(pages)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));

    expect(hrefs).toEqual(BROWSE_NAV.map((item) => item.href));
    expect(hrefs).toEqual([
      ...PRIMARY_NAV.map((item) => item.href),
      "/settings",
    ]);
  });

  it("marks the current page", async () => {
    location.pathname = "/menus/christmas";
    const pages = await openBrowse();

    expect(
      within(pages)
        .getByRole("link", { name: "Menus" })
        .getAttribute("aria-current"),
    ).toBe("page");
  });

  it("closes when a page is chosen", async () => {
    const pages = await openBrowse();
    fireEvent.click(within(pages).getByRole("link", { name: "Menus" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("navigation", { name: "All pages" }),
      ).toBeNull(),
    );
  });
});
