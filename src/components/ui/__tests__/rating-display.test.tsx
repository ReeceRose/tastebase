// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { InteractiveRating } from "@/components/ui/rating-display";

function Harness() {
  const [rating, setRating] = useState<number | null>(null);
  return (
    <InteractiveRating
      rating={rating ?? undefined}
      onRatingChange={(value) => setRating(value ?? null)}
    />
  );
}

describe("InteractiveRating", () => {
  afterEach(cleanup);

  it("is a named radio group with a name for every star", () => {
    render(<Harness />);
    expect(screen.getByRole("radiogroup", { name: "Rating" })).toBeVisible();
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    expect(screen.getByRole("radio", { name: "1 star" })).not.toBeChecked();
  });

  it("can be set and changed from the keyboard", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    await user.keyboard(" ");
    expect(screen.getByRole("radio", { name: "1 star" })).toBeChecked();
    await user.keyboard("{ArrowRight>}{/ArrowRight}");
    expect(screen.getByRole("radio", { name: "2 stars" })).toBeChecked();
  });

  it("clears when the chosen star is pressed again", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const star = screen.getByRole("radio", { name: "4 stars" });
    await user.click(star);
    expect(star).toBeChecked();
    await user.click(star);
    expect(star).not.toBeChecked();
  });
});
