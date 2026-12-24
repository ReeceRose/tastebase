// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextMenuStrip } from "@/components/cards/next-menu-strip";
import { setMenuTaskDone } from "@/lib/server-actions/menu-task-actions";
import { RecipeSwatch } from "@/lib/types";
import type { HomeMenu } from "@/lib/types/home-types";

vi.mock("@/lib/server-actions/menu-task-actions", () => ({
  setMenuTaskDone: vi.fn(),
}));

const menu: HomeMenu = {
  id: "m1",
  slug: "christmas",
  title: "Christmas dinner",
  swatch: RecipeSwatch.TOMATO,
  eventDate: "2026-12-25",
  today: "2026-12-22",
  isOwner: true,
  ownerName: "Ree",
  tasks: [{ id: "t1", label: "Make the cranberry sauce", time: null }],
};

describe("NextMenuStrip", () => {
  afterEach(cleanup);

  it("ticks a task and keeps it on screen", async () => {
    vi.mocked(setMenuTaskDone).mockResolvedValue({ success: true, data: null });
    render(<NextMenuStrip menu={menu} />);
    expect(screen.getByText("In 3 days")).toBeInTheDocument();
    const box = screen.getByRole("checkbox", {
      name: "Make the cranberry sauce",
    });
    await userEvent.setup().click(box);
    expect(setMenuTaskDone).toHaveBeenCalledWith("m1", "t1", true);
    expect(box).toBeChecked();
  });

  it("unticks it when it didn't save", async () => {
    vi.mocked(setMenuTaskDone).mockResolvedValue({
      success: false,
      error: "No",
    });
    render(<NextMenuStrip menu={menu} />);
    const box = screen.getByRole("checkbox");
    await userEvent.setup().click(box);
    await waitFor(() => expect(box).not.toBeChecked());
  });

  it("gives nothing to tick on someone else's menu", () => {
    render(<NextMenuStrip menu={{ ...menu, isOwner: false }} />);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByText("Make the cranberry sauce")).toBeInTheDocument();
    expect(screen.getByText(/Ree's menu/)).toBeInTheDocument();
  });
});
