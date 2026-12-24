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
import { CookMode } from "@/components/layout/cook-mode";
import { saveJournalEntry } from "@/lib/server-actions/journal-actions";
import { recordRecipeCook } from "@/lib/server-actions/recipe-cook-actions";
import { MeasurementUnit, RecipeSwatch, TemperatureUnit } from "@/lib/types";
import type { RecipeView } from "@/lib/types/cook-types";
import type { RecipeWithRelations } from "@/lib/types/recipe-types";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/server-actions/recipe-cook-actions", () => ({
  recordRecipeCook: vi.fn(),
}));

vi.mock("@/lib/server-actions/journal-actions", () => ({
  saveJournalEntry: vi.fn(),
}));
vi.mock("@/lib/server-actions/recipe-image-actions", () => ({
  uploadRecipeImage: vi.fn(),
}));

vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

const KEY = "tastebase:cook:r1";
const FINISH_KEY = "tastebase:cook-finish:r1";
const RECORDED = {
  success: true,
  recorded: true,
  timesCooked: 4,
  cookedOn: "2026-12-21",
  error: null,
};
const MINUTE = 60_000;

const recipe = Object.assign({} as RecipeWithRelations, {
  id: "r1",
  slug: "ragu",
  title: "Ragu",
  servings: 4,
  isPublic: true,
  images: [],
  videos: [],
  ingredients: [
    {
      id: "flour",
      name: "flour",
      amount: "2",
      unit: "cups",
      groupName: null,
      notes: null,
      isOptional: false,
      sortOrder: 0,
    },
  ],
  instructions: [
    { id: "s1", stepNumber: 1, instruction: "Add the flour", timeMinutes: 10 },
    { id: "s2", stepNumber: 2, instruction: "Stir", timeMinutes: null },
    { id: "s3", stepNumber: 3, instruction: "Serve", timeMinutes: null },
  ],
});

const UNSCALED: RecipeView = { servings: null, units: null };

function cook(view: RecipeView = UNSCALED) {
  return render(
    <CookMode
      recipe={recipe}
      swatch={RecipeSwatch.LEEK}
      view={view}
      measurementSystem={view.units ?? MeasurementUnit.IMPERIAL}
      temperatureUnit={TemperatureUnit.CELSIUS}
    />,
  );
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const press = (name: string | RegExp) => fireEvent.click(button(name));
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function swipe(target: Element, from: [number, number], to: [number, number]) {
  const [startX, startY] = from;
  const [endX, endY] = to;
  fireEvent.touchStart(target, {
    touches: [{ clientX: startX, clientY: startY }],
  });
  fireEvent.touchEnd(target, {
    changedTouches: [{ clientX: endX, clientY: endY }],
  });
}

async function goToLastStep() {
  press("Next step");
  press("Next step");
  await wait(1000);
}

async function finishCooking(view: RecipeView = UNSCALED) {
  vi.mocked(recordRecipeCook).mockResolvedValue(RECORDED);
  const page = cook(view);
  await goToLastStep();
  press("Finish cooking");
  await wait(0);
  await wait(1000);
  return page;
}

const nextTime = () => screen.getByLabelText("One line for next time");
const writeLine = (value: string) =>
  fireEvent.change(nextTime(), { target: { value } });

describe("CookMode", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.sessionStorage.clear();
    push.mockClear();
    vi.mocked(recordRecipeCook).mockReset();
    vi.mocked(saveJournalEntry).mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("scales the amounts and goes back with the same view", () => {
    cook({ servings: 8, units: MeasurementUnit.IMPERIAL });
    expect(screen.getByText("4 cups")).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent(
      "Scaled to 8. Amounts in the method aren't scaled.",
    );
    fireEvent.keyDown(window, { key: "Escape" });
    expect(push).toHaveBeenCalledWith(
      "/recipes/ragu?servings=8&units=imperial",
    );
  });

  it("says when the screen may sleep", () => {
    cook();
    expect(screen.getByText(/Your screen may sleep/)).toBeInTheDocument();
  });

  it("picks up the step and timer after a reload", async () => {
    const first = cook();
    press("Start 10 min timer");
    press("Next step");
    first.unmount();
    await wait(MINUTE);

    cook();
    expect(screen.getByText("Stir")).toBeInTheDocument();
    expect(screen.getByText("step 1: 9:00")).toBeInTheDocument();
    press("Start from step 1");
    expect(screen.getByText("Add the flour")).toBeInTheDocument();
    expect(screen.queryByText(/Picked up at/)).toBeNull();
  });

  it("keeps an ended timer up until it's dismissed", async () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, "vibrate", {
      configurable: true,
      value: vibrate,
    });
    cook();
    press("Start 10 min timer");
    await wait(10 * MINUTE + 1000);
    await wait(9000);
    expect(screen.getByRole("alert")).toHaveTextContent("Time's up: step 1");
    expect(vibrate.mock.calls.length).toBeGreaterThan(1);

    press("Dismiss timer for step 1");
    expect(screen.queryByRole("alert")).toBeNull();
    vibrate.mockClear();
    await wait(10_000);
    expect(vibrate).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
  });

  it("shows a timer that ended while the page was closed", async () => {
    const first = cook();
    press("Start 10 min timer");
    first.unmount();
    await wait(15 * MINUTE);
    cook();
    expect(screen.getByRole("alert")).toHaveTextContent("Time's up: step 1");
    expect(screen.getByText("Ended 5 min ago")).toBeInTheDocument();
  });

  it("asks before leaving while a timer runs", () => {
    cook();
    press("Start 10 min timer");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    press("Keep cooking");
    expect(push).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("link", { name: "Leave cook mode" }));
    press("Leave cook mode");
    expect(push).toHaveBeenCalledWith("/recipes/ragu");
  });

  it("doesn't finish on the second tap of a double tap", async () => {
    vi.mocked(recordRecipeCook).mockResolvedValue(RECORDED);
    cook();
    press("Next step");
    press("Next step");
    press("Finish cooking");
    expect(recordRecipeCook).not.toHaveBeenCalled();

    await wait(1000);
    press("Finish cooking");
    await wait(0);
    expect(recordRecipeCook).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText("You've made this 4 times now."),
    ).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
  });

  it.each([
    [
      "is refused",
      () =>
        Promise.resolve({
          success: false,
          recorded: false,
          timesCooked: 0,
          cookedOn: null,
          error: "Nope",
        }),
      "Nope",
    ],
    [
      "never arrives",
      () => Promise.reject(new Error("offline")),
      "Couldn't mark this recipe as cooked. Check your connection and try again.",
    ],
  ])("stays put when saving the cook %s", async (_name, respond, message) => {
    vi.mocked(recordRecipeCook).mockImplementation(respond);
    cook();
    await goToLastStep();
    press("Finish cooking");
    await wait(0);
    expect(toast.error).toHaveBeenCalledWith(message);
    expect(push).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem(KEY)).not.toBeNull();
  });

  it("starts each step at the top and only moves on sideways swipes", () => {
    cook();
    const main = screen.getByRole("main");
    main.scrollTop = 300;
    swipe(main, [300, 300], [200, 180]);
    expect(screen.getByText("Add the flour")).toBeInTheDocument();
    expect(main.scrollTop).toBe(300);
    swipe(main, [300, 300], [150, 310]);
    expect(screen.getByText("Stir")).toBeInTheDocument();
    expect(main.scrollTop).toBe(0);
  });

  it("leaves swipes on a photo strip alone", () => {
    cook();
    const main = screen.getByRole("main");
    const strip = document.createElement("div");
    strip.setAttribute("data-own-swipe", "");
    main.append(strip);
    swipe(strip, [300, 300], [150, 300]);
    expect(screen.getByText("Add the flour")).toBeInTheDocument();
    strip.remove();
  });

  it("keeps focus off the page behind it, and gives it back", () => {
    const view = render(
      <div>
        <nav>Behind</nav>
        <CookMode
          recipe={recipe}
          swatch={RecipeSwatch.LEEK}
          view={UNSCALED}
          measurementSystem={MeasurementUnit.IMPERIAL}
          temperatureUnit={TemperatureUnit.CELSIUS}
        />
      </div>,
    );
    const behind = screen.getByText("Behind");
    expect(behind).toHaveAttribute("inert");
    view.rerender(
      <div>
        <nav>Behind</nav>
      </div>,
    );
    expect(behind).not.toHaveAttribute("inert");
  });

  describe("the finish screen", () => {
    it("ignores the second tap of a double tap on Finish", async () => {
      vi.mocked(recordRecipeCook).mockResolvedValue(RECORDED);
      cook();
      await goToLastStep();
      press("Finish cooking");
      await wait(0);
      press("Save to the cook log");
      press("Skip");
      expect(push).not.toHaveBeenCalled();
    });

    it("saves what was filled in and goes back with the same view", async () => {
      vi.mocked(saveJournalEntry).mockResolvedValue({
        success: true,
        error: null,
      });
      await finishCooking({ servings: 8, units: MeasurementUnit.METRIC });
      fireEvent.click(screen.getByRole("radio", { name: "4 stars" }));
      writeLine("Half the chili");
      press("Save to the cook log");
      await wait(0);
      expect(saveJournalEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          id: null,
          recipes: [{ recipeId: "r1", title: "Ragu" }],
          rating: 4,
          content: "Half the chili",
          isPrivate: false,
          happenedOn: "2026-12-21",
        }),
        expect.stringMatching(/^[\w-]{21}$/),
      );
      expect(push).toHaveBeenCalledWith(
        "/recipes/ragu?servings=8&units=metric",
      );
      expect(window.sessionStorage.getItem(FINISH_KEY)).toBeNull();
    });

    it.each([
      ["Skip", "Never mind"],
      ["Save to the cook log", "   "],
    ])("leaves without an entry on %s", async (name, line) => {
      await finishCooking();
      writeLine(line);
      press(name);
      await wait(0);
      expect(saveJournalEntry).not.toHaveBeenCalled();
      expect(push).toHaveBeenCalledWith("/recipes/ragu");
      expect(window.sessionStorage.getItem(FINISH_KEY)).toBeNull();
    });

    it("keeps everything after a failed save and retries the same entry", async () => {
      vi.mocked(saveJournalEntry)
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce({ success: false, error: "Nope" })
        .mockResolvedValueOnce({ success: true, error: null });
      await finishCooking();
      writeLine("Half the chili");
      press("Save to the cook log");
      await wait(0);
      expect(screen.getByRole("alert")).toHaveTextContent(/didn't save/);
      press("Try again");
      await wait(0);
      expect(screen.getByRole("alert")).toHaveTextContent("Nope");
      expect(nextTime()).toHaveValue("Half the chili");
      expect(push).not.toHaveBeenCalled();

      press("Try again");
      await wait(0);
      expect(push).toHaveBeenCalledTimes(1);
      const ids = vi.mocked(saveJournalEntry).mock.calls.map((call) => call[1]);
      expect(ids).toHaveLength(3);
      expect(new Set(ids).size).toBe(1);
    });

    it("comes back after a reload without recording another cook", async () => {
      const first = await finishCooking();
      writeLine("Half the chili");
      first.unmount();
      cook();
      expect(nextTime()).toHaveValue("Half the chili");
      expect(recordRecipeCook).toHaveBeenCalledTimes(1);
    });

    it("leaves on Escape only when nothing is filled in", async () => {
      await finishCooking();
      writeLine("Half the chili");
      fireEvent.keyDown(nextTime(), { key: "Escape" });
      expect(push).not.toHaveBeenCalled();
      writeLine("");
      fireEvent.keyDown(nextTime(), { key: "Escape" });
      expect(push).toHaveBeenCalledWith("/recipes/ragu");
    });

    it("still asks about a running timer before finishing", async () => {
      vi.mocked(recordRecipeCook).mockResolvedValue(RECORDED);
      cook();
      press("Start 10 min timer");
      await goToLastStep();
      press("Finish cooking");
      expect(recordRecipeCook).not.toHaveBeenCalled();
      press("Finish anyway");
      await wait(100);
      expect(screen.getByText("Nicely done.")).toHaveFocus();
    });
  });
});
