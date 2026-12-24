// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RecipeJumpBar } from "@/components/navigation/recipe-jump-bar";
import { RecipeSectionId } from "@/lib/types";
import { START_COOKING_ID } from "@/lib/utils/recipe-sections";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("servings=6"),
}));

let startTop = 0;

function place(element: HTMLElement, top: () => number) {
  element.getBoundingClientRect = () => new DOMRect(0, top(), 300, 52);
}

function renderPage(hasSteps = true) {
  render(
    <>
      <div id={START_COOKING_ID} />
      <section data-testid="ingredients">
        <h2 id={RecipeSectionId.INGREDIENTS}>Ingredients</h2>
      </section>
      <section data-testid="method">
        <h2 id={RecipeSectionId.METHOD}>Method</h2>
      </section>
      <RecipeJumpBar slug="chili" hasSteps={hasSteps} />
    </>,
  );
  place(
    document.getElementById(START_COOKING_ID) as HTMLElement,
    () => startTop,
  );
  place(screen.getByTestId("ingredients"), () => -500);
  place(screen.getByTestId("method"), () => 100);
}

async function scrollStartTo(top: number) {
  startTop = top;
  fireEvent.scroll(window);
  await act(
    () =>
      new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
  );
}

describe("RecipeJumpBar", () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
    window.matchMedia = vi.fn(() => ({ matches: true }) as MediaQueryList);
    Object.defineProperty(document.documentElement, "scrollHeight", {
      value: 5000,
      configurable: true,
    });
  });
  afterEach(cleanup);

  it("shows only while the hero's button is off screen", async () => {
    renderPage();
    await scrollStartTo(200);
    expect(screen.queryByRole("navigation")).toBeNull();
    await scrollStartTo(-300);
    expect(
      screen.getByRole("navigation", { name: "On this recipe" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Cook" })).toHaveAttribute(
      "href",
      "/recipes/chili/cook?servings=6",
    );
    expect(
      document.documentElement.style.getPropertyValue("--toast-floor"),
    ).not.toBe("");
    await scrollStartTo(200);
    expect(
      document.documentElement.style.getPropertyValue("--toast-floor"),
    ).toBe("");
  });

  it("marks where the reader is and moves focus on a jump", async () => {
    renderPage();
    await scrollStartTo(-300);
    const method = screen.getByRole("link", { name: "Method" });
    expect(method).toHaveAttribute("aria-current", "location");
    fireEvent.click(method);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 84, behavior: "auto" });
    expect(document.getElementById(RecipeSectionId.METHOD)).toHaveFocus();
    expect(window.location.hash).toBe(`#${RecipeSectionId.METHOD}`);
  });

  it("leaves Method out when there are no steps", async () => {
    renderPage(false);
    await scrollStartTo(-300);
    expect(screen.queryByRole("link", { name: "Method" })).toBeNull();
    expect(screen.getByRole("link", { name: "Notes" })).toBeVisible();
  });
});
