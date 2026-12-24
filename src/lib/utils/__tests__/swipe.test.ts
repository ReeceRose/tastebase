import { describe, expect, it } from "vitest";
import { swipeDirection } from "@/lib/utils/swipe";

const start = { x: 200, y: 200 };

describe("swipeDirection", () => {
  it.each([
    ["left", { x: 100, y: 210 }, 1],
    ["right", { x: 300, y: 190 }, -1],
    ["too short", { x: 150, y: 200 }, 0],
    ["a diagonal scroll", { x: 120, y: 290 }, 0],
    ["a vertical scroll", { x: 190, y: 20 }, 0],
  ])("reads %s", (_name, end, expected) => {
    expect(swipeDirection(start, end)).toBe(expected);
  });
});
