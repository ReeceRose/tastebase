import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { recipeCollections, recipes } from "@/db/schema.recipes";
import {
  getDinnerPicks,
  getHouseActivity,
  getLatestFromHouse,
  getRecentlyOpened,
} from "@/lib/server-actions/home-actions";
import {
  getJournal,
  getRecipeJournal,
} from "@/lib/server-actions/journal-actions";
import { getJournalPhotos } from "@/lib/server-actions/journal-lookback-actions";
import { getLibraryPage } from "@/lib/server-actions/library-actions";
import { getMenus } from "@/lib/server-actions/menu-actions";
import {
  getFavouritesTile,
  getRecipeList,
  getRecipeLists,
} from "@/lib/server-actions/recipe-list-actions";
import { getTagTiles } from "@/lib/server-actions/recipe-tags-actions";
import { JournalFilter, LibraryScope } from "@/lib/types";
import { parseLibraryParams } from "@/lib/utils/library-params";

vi.mock("@/db", async () => {
  const { default: Database } = await import("better-sqlite3");
  const { drizzle } = await import("drizzle-orm/better-sqlite3");
  const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
  const schema = await import("@/db/schema");

  const testDb = drizzle(new Database(":memory:"), { schema });
  migrate(testDb, { migrationsFolder: "./src/db/migrations" });
  return { db: testDb };
});

vi.mock("@/lib/auth/auth", () => ({
  auth: {
    api: { getSession: async () => ({ user: { id: "user-1" } }) },
  },
}));

vi.mock("@/lib/utils/request-time-zone", () => ({
  getRequestTimeZone: async () => "UTC",
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const LIST_ID = "list-1";
const allRecipes = parseLibraryParams({}, LibraryScope.ALL);

function breakDatabase() {
  vi.spyOn(db, "select").mockImplementation(() => {
    throw new Error("database is locked");
  });
}

describe("loading the main collections", () => {
  beforeEach(async () => {
    await db.delete(recipes);
    await db.delete(users);
    await db
      .insert(users)
      .values({ id: "user-1", name: "Ree", email: "ree@example.com" });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reports no error when there's simply nothing there", async () => {
    expect(await getLibraryPage(allRecipes)).toEqual({
      recipes: [],
      total: 0,
      hasMore: false,
      error: null,
    });
    expect(await getDinnerPicks(0)).toMatchObject({ picks: [], error: null });
    expect((await getHouseActivity(4, 4)).error).toBeNull();
    expect(await getLatestFromHouse(8, 0)).toEqual({
      recipes: [],
      error: null,
    });
    expect(await getRecentlyOpened(8)).toEqual({ recipes: [], error: null });
    expect(await getMenus()).toEqual({ menus: [], error: null });
    expect(await getRecipeLists()).toEqual({ lists: [], error: null });
    expect((await getFavouritesTile())?.recipeCount).toBe(0);
    expect(await getTagTiles()).toEqual({ tags: [], error: null });
    expect((await getJournalPhotos(1)).error).toBeNull();
    expect((await getRecipeJournal("pizza")).error).toBeNull();
    expect(await getRecipeList(LIST_ID)).toBeNull();
  });

  it("says so when they couldn't be read", async () => {
    await db.insert(recipeCollections).values({
      id: LIST_ID,
      userId: "user-1",
      name: "Weeknights",
    });
    breakDatabase();

    expect((await getLibraryPage(allRecipes)).error).toBe(
      "Your recipes didn't load. Try again.",
    );
    expect((await getDinnerPicks(0)).error).toContain("didn't load");
    expect((await getHouseActivity(4, 4)).error).toContain("didn't load");
    expect((await getLatestFromHouse(8, 0)).error).toContain("didn't load");
    expect((await getRecentlyOpened(8)).error).toContain("didn't load");
    expect((await getMenus()).error).toBe("Your menus didn't load. Try again.");
    expect((await getRecipeLists()).error).toBe(
      "Your lists didn't load. Try again.",
    );
    expect(await getFavouritesTile()).toBeNull();
    expect((await getTagTiles()).error).toContain("didn't load");
    expect((await getJournalPhotos(1)).error).toContain("didn't load");
    expect((await getJournal(JournalFilter.ALL)).error).toContain(
      "didn't load",
    );
    expect(await getRecipeJournal("pizza")).toEqual({
      success: false,
      entries: [],
      hasMore: false,
      error: "The cook log didn't load. Try again.",
    });
    await expect(getRecipeList(LIST_ID)).rejects.toThrow("didn't load");
  });
});
