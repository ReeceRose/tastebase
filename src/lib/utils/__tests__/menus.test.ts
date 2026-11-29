import { describe, expect, it } from "vitest";
import { MenuCourseKind, RecipeSwatch } from "@/lib/types";
import type { MenuCourse, MenuTask } from "@/lib/types/menu-types";
import {
  buildTimeline,
  dayOffsetLabel,
  formatClock,
  formatCountdown,
  formatMenuDate,
  formatStepNumbers,
  shiftDay,
  snapshotStep,
  stepGaps,
  stepsHaveChanged,
} from "@/lib/utils/menus";

function task(overrides: Partial<MenuTask>): MenuTask {
  return {
    id: "task",
    itemId: null,
    label: "Task",
    dayOffset: 0,
    time: null,
    durationMinutes: null,
    stepNumbers: [],
    stepsChanged: false,
    done: false,
    ...overrides,
  };
}

const steps = [1, 2, 3, 4].map((number) => ({
  number,
  text: `Step ${number}`,
}));

const courses: MenuCourse[] = [
  {
    id: "mains",
    kind: MenuCourseKind.MAIN,
    label: null,
    serveTime: "18:00",
    dishes: [
      {
        id: "turkey",
        courseId: "mains",
        recipeId: "recipe-turkey",
        recipeSlug: "turkey",
        recipeServings: 8,
        swatch: RecipeSwatch.CARROT,
        title: "Turkey",
        description: null,
        servings: 10,
        steps,
      },
      {
        id: "rolls",
        courseId: "mains",
        recipeId: null,
        recipeSlug: null,
        recipeServings: null,
        swatch: RecipeSwatch.MUSHROOM,
        title: "Rolls",
        description: null,
        servings: null,
        steps: [],
      },
    ],
  },
  {
    id: "starters",
    kind: MenuCourseKind.APPETIZER,
    label: null,
    serveTime: "16:00",
    dishes: [],
  },
];

describe("menu dates", () => {
  it("shifts calendar days across month ends", () => {
    expect(shiftDay("2026-12-01", -1)).toBe("2026-11-30");
    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("formats the day without a time zone shift", () => {
    expect(formatMenuDate("2026-12-25")).toBe("Friday, December 25, 2026");
  });

  it("counts down to the day", () => {
    expect(formatCountdown("2026-12-25", "2026-12-25")).toBe("Today");
    expect(formatCountdown("2026-12-25", "2026-12-24")).toBe("Tomorrow");
    expect(formatCountdown("2026-12-25", "2026-11-28")).toBe("In 27 days");
    expect(formatCountdown("2026-12-25", "2026-12-28")).toBe("3 days ago");
  });

  it("names days relative to the event", () => {
    expect(dayOffsetLabel(0)).toBe("On the day");
    expect(dayOffsetLabel(-1)).toBe("Day before");
    expect(dayOffsetLabel(-3)).toBe("3 days before");
  });

  it("formats clock times", () => {
    expect(formatClock("00:15")).toBe("12:15 am");
    expect(formatClock("12:00")).toBe("12:00 pm");
    expect(formatClock("18:30")).toBe("6:30 pm");
  });
});

describe("formatStepNumbers", () => {
  it("collapses runs into ranges", () => {
    expect(formatStepNumbers([5])).toBe("step 5");
    expect(formatStepNumbers([4, 2, 3, 7])).toBe("steps 2–4, 7");
    expect(formatStepNumbers([1, 3, 5])).toBe("steps 1, 3, 5");
    expect(formatStepNumbers([])).toBe("");
  });
});

describe("stepsHaveChanged", () => {
  it("spots edited and missing steps", () => {
    const snapshot = [snapshotStep("Step 2"), snapshotStep("Step 3")];
    expect(stepsHaveChanged([2, 3], snapshot, steps)).toBe(false);
    expect(
      stepsHaveChanged([2, 3], snapshot, [
        ...steps.slice(0, 2),
        { number: 3, text: "Something new" },
      ]),
    ).toBe(true);
    expect(stepsHaveChanged([2, 3], snapshot, steps.slice(0, 2))).toBe(true);
    expect(stepsHaveChanged([], null, steps)).toBe(false);
  });
});

describe("stepGaps", () => {
  it("lists steps no task covers, skipping dishes without steps", () => {
    expect(stepGaps(courses, [])).toEqual([
      {
        dishId: "turkey",
        title: "Turkey",
        missing: [1, 2, 3, 4],
        planned: false,
      },
    ]);
    expect(
      stepGaps(courses, [
        task({ id: "a", itemId: "turkey", stepNumbers: [1, 2] }),
        task({ id: "b", itemId: "turkey", stepNumbers: [4] }),
      ]),
    ).toEqual([
      { dishId: "turkey", title: "Turkey", missing: [3], planned: true },
    ]);
    expect(
      stepGaps(courses, [
        task({ itemId: "turkey", stepNumbers: [1, 2, 3, 4] }),
      ]),
    ).toEqual([]);
  });
});

describe("buildTimeline", () => {
  it("groups by day, sorts untimed tasks first, and marks serve times", () => {
    const days = buildTimeline("2026-12-25", courses, [
      task({ id: "late", time: "17:00" }),
      task({ id: "early", time: "09:00" }),
      task({ id: "anytime" }),
      task({ id: "ahead", dayOffset: -2 }),
    ]);
    expect(days.map((day) => [day.dayOffset, day.date])).toEqual([
      [-2, "2026-12-23"],
      [0, "2026-12-25"],
    ]);
    expect(days[1].tasks.map((item) => item.id)).toEqual([
      "anytime",
      "early",
      "late",
    ]);
    expect(days[1].serveMarkers.map((marker) => marker.label)).toEqual([
      "Appetizers",
      "Mains",
    ]);
    expect(days[0].serveMarkers).toEqual([]);
  });
});
