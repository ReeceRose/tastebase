import { describe, expect, it } from "vitest";
import { nextLibraryReturn } from "@/lib/utils/library-return";

const filtered = "/recipes?maxTime=30&page=2";

describe("nextLibraryReturn", () => {
  it("remembers the library's filters", () => {
    expect(nextLibraryReturn(null, "/recipes", "maxTime=30&page=2")).toBe(
      filtered,
    );
  });

  it("forgets them when the library is opened without any", () => {
    expect(nextLibraryReturn(filtered, "/recipes", "")).toBeNull();
  });

  it.each(["/recipes/ragu", "/recipes/ragu/cook", "/recipes/ragu/edit"])(
    "keeps them on %s",
    (path) => {
      expect(nextLibraryReturn(filtered, path, "servings=8")).toBe(filtered);
    },
  );

  it.each(["/", "/journal", "/recipes/lists", "/recipes/lists/abc"])(
    "drops them on %s",
    (path) => {
      expect(nextLibraryReturn(filtered, path, "")).toBeNull();
    },
  );
});
