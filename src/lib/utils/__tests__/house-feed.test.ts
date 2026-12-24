import { describe, expect, it } from "vitest";
import { HouseFeedKind } from "@/lib/types";
import type { HouseFeedItem } from "@/lib/types/house-feed-types";
import type { JournalEntry } from "@/lib/types/journal-types";
import type { RecipeNoteWithAuthor } from "@/lib/types/recipe-types";
import {
  buildHouseFeed,
  findPinnedNote,
  houseCookLine,
  houseFeedPageHref,
  withoutLogParam,
} from "@/lib/utils/house-feed";
import { dayToTimestamp } from "@/lib/utils/journal";

const entry = (id: string, day: string) =>
  ({ id, happenedAt: dayToTimestamp(day) }) as JournalEntry;
const note = (id: string, at: string) =>
  ({
    id,
    createdAt: new Date(at),
    isPinned: false,
    isPrivate: false,
  }) as RecipeNoteWithAuthor;
const ids = (items: HouseFeedItem[]) =>
  items.map((item) =>
    item.kind === HouseFeedKind.ENTRY ? item.entry.id : item.note.id,
  );

describe("buildHouseFeed", () => {
  const entries = [
    entry("e3", "2026-03-10"),
    entry("e2", "2026-03-10"),
    entry("e1", "2026-03-01"),
  ];

  it("merges newest day first, with cooks before notes on the same day", () => {
    const notes = [
      note("old", "2026-02-01T10:00:00Z"),
      note("morning", "2026-03-10T08:00:00Z"),
      note("evening", "2026-03-10T20:00:00Z"),
      note("between", "2026-03-05T10:00:00Z"),
    ];
    expect(ids(buildHouseFeed(entries, notes, false, "UTC"))).toEqual([
      "e3",
      "e2",
      "evening",
      "morning",
      "between",
      "e1",
      "old",
    ]);
  });

  it("puts a note on the reader's day", () => {
    const late = [note("late", "2026-03-11T02:00:00Z")];
    expect(ids(buildHouseFeed(entries, late, false, "UTC"))[0]).toBe("late");
    expect(
      ids(buildHouseFeed(entries, late, false, "America/Toronto"))[2],
    ).toBe("late");
  });

  it("holds older notes back until the entries around them load", () => {
    const notes = [
      note("shown", "2026-03-05T10:00:00Z"),
      note("same-day", "2026-03-01T10:00:00Z"),
      note("old", "2026-02-01T10:00:00Z"),
    ];
    expect(ids(buildHouseFeed(entries, notes, true, "UTC"))).toEqual([
      "e3",
      "e2",
      "shown",
      "e1",
    ]);
  });
});

describe("house feed helpers", () => {
  it("never surfaces a private note as pinned", () => {
    const pinned = { ...note("a", "2026-03-01T10:00:00Z"), isPinned: true };
    expect(findPinnedNote([pinned])?.id).toBe("a");
    expect(findPinnedNote([{ ...pinned, isPrivate: true }])).toBeNull();
  });

  it("says how often and by how many", () => {
    const last = { lastCookedAt: null, lastCookedBy: null };
    expect(houseCookLine({ count: 9, people: 3, ...last })).toBe(
      "Cooked 9 times by 3 of you",
    );
    expect(houseCookLine({ count: 1, people: 1, ...last })).toBe(
      "Cooked once by one of you",
    );
    expect(houseCookLine({ count: 0, people: 0, ...last })).toBeNull();
  });

  it("keeps servings and units in its links", () => {
    expect(houseFeedPageHref("/recipes/a", "servings=6&log=1", 2)).toBe(
      "/recipes/a?servings=6&feed=2",
    );
    expect(withoutLogParam("/recipes/a", "?log=1&units=metric")).toBe(
      "/recipes/a?units=metric",
    );
    expect(withoutLogParam("/recipes/a", "?log=1")).toBe("/recipes/a");
  });
});
