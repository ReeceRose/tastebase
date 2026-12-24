import { describe, expect, it } from "vitest";
import { LibraryScope, LibraryVisibility } from "@/lib/types";
import type { LibraryFacets, LibraryFilters } from "@/lib/types/recipe-types";
import {
  activeLibraryFilters,
  libraryFilterSelects,
  NO_FILTERS,
} from "@/lib/utils/library-filters";
import {
  libraryParamsToQuery,
  parseLibraryParams,
} from "@/lib/utils/library-params";

const facets: LibraryFacets = {
  members: [
    { id: "me", name: "Morgan Lee" },
    { id: "priya", name: "Priya Shah" },
  ] as LibraryFacets["members"],
  cuisines: ["Italian"],
  sources: ["seriouseats.com"],
  tags: ["weeknight", "vegan"],
  lists: [{ id: "list-1", name: "Sunday dinners" }],
};

const QUERY =
  "list=list-1&q=beans&author=priya&difficulty=hard&cuisine=Italian&source=seriouseats.com&tags=weeknight%2Cvegan&maxTime=30&sort=title&view=list";

function read(query: string): LibraryFilters {
  return parseLibraryParams(Object.fromEntries(new URLSearchParams(query)));
}

function chips(filters: LibraryFilters) {
  return activeLibraryFilters(filters, facets, "me");
}

describe("activeLibraryFilters", () => {
  it("names every filter in the URL", () => {
    expect(chips(read(QUERY)).map((chip) => chip.removeLabel)).toEqual([
      "Remove time filter: Under 30 min",
      "Remove cook filter: Priya",
      "Remove list filter: Sunday dinners",
      "Remove difficulty filter: Takes effort",
      "Remove cuisine filter: Italian",
      "Remove source filter: seriouseats.com",
      "Remove tag filter: weeknight",
      "Remove tag filter: vegan",
    ]);
  });

  it("takes only its own part out of the URL", () => {
    const filters = read(QUERY);
    const without = Object.fromEntries(
      chips(filters).map((chip) => [
        chip.label,
        libraryParamsToQuery({ ...filters, ...chip.removal }),
      ]),
    );
    expect(without["Under 30 min"]).toBe(QUERY.replace("&maxTime=30", ""));
    expect(without.Priya).toBe(QUERY.replace("&author=priya", ""));
    expect(without["Sunday dinners"]).toBe(QUERY.replace("list=list-1&", ""));
    expect(without["Takes effort"]).toBe(QUERY.replace("&difficulty=hard", ""));
    expect(without.Italian).toBe(QUERY.replace("&cuisine=Italian", ""));
    expect(without.weeknight).toBe(QUERY.replace("weeknight%2C", ""));
  });

  it("keeps the search, sort and view when clearing", () => {
    expect(libraryParamsToQuery({ ...read(QUERY), ...NO_FILTERS })).toBe(
      "q=beans&sort=title&view=list",
    );
  });

  it("shows only whose recipes when that overrides a cook", () => {
    const [chip, ...rest] = chips(read("show=mine&author=priya"));
    expect(rest).toEqual([]);
    expect(chip.label).toBe("Just mine");
    expect(chip.removal).toEqual({
      visibility: LibraryVisibility.ALL,
      authorId: null,
    });
  });

  it("still shows filters from an old link", () => {
    const labels = chips(
      read("list=gone&author=gone&cuisine=Thai&maxTime=45"),
    ).map((chip) => chip.label);
    expect(labels).toEqual([
      "Under 45 min",
      "Someone else",
      "Another list",
      "Thai",
    ]);
  });

  it("leaves out the list on a list's own page", () => {
    const filters = {
      ...parseLibraryParams({}, LibraryScope.LIST),
      listId: "list-1",
    };
    expect(chips(filters)).toEqual([]);
    expect(
      libraryFilterSelects(filters, facets).map((select) => select.label),
    ).not.toContain("List");
  });
});
