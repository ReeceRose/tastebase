import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { recipeFavorites, recipes, recipeViews } from "@/db/schema.recipes";
import {
  getUserFavoriteRecipes,
  setFavourite,
} from "@/lib/server-actions/recipe-favorites-actions";
import {
  getRecentlyViewedRecipes,
  trackRecipeView,
} from "@/lib/server-actions/recipe-tracking-actions";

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

const HIDDEN = ["archived", "sams-secret"];

function recipe(id: string, userId: string, isPublic: boolean) {
  return { id, slug: id, title: id, userId, isPublic };
}

describe("which recipes favourites and views reach", () => {
  beforeEach(async () => {
    await db.delete(recipes);
    await db.delete(users);
    await db.insert(users).values([
      { id: "user-1", name: "Ree", email: "ree@example.com" },
      { id: "user-2", name: "Sam", email: "sam@example.com" },
    ]);
    await db
      .insert(recipes)
      .values([
        recipe("mine", "user-1", false),
        recipe("shared", "user-2", true),
        recipe("sams-secret", "user-2", false),
        { ...recipe("archived", "user-1", true), isArchived: true },
      ]);
  });

  it("only takes recipes the person can see", async () => {
    for (const id of ["mine", "shared"]) {
      expect((await setFavourite(id, true)).success).toBe(true);
      expect((await trackRecipeView(id)).success).toBe(true);
    }
    for (const id of HIDDEN) {
      expect((await setFavourite(id, true)).success).toBe(false);
      expect((await trackRecipeView(id)).success).toBe(false);
    }
  });

  it("leaves out recipes that were hidden later", async () => {
    const at = new Date("2026-01-01T00:00:00.000Z");
    const rows = ["mine", ...HIDDEN].map((recipeId) => ({
      id: `row-${recipeId}`,
      recipeId,
      userId: "user-1",
    }));
    await db
      .insert(recipeFavorites)
      .values(rows.map((row) => ({ ...row, favoritedAt: at })));
    await db
      .insert(recipeViews)
      .values(rows.map((row) => ({ ...row, viewedAt: at })));

    const favourites = await getUserFavoriteRecipes();
    const views = await getRecentlyViewedRecipes();
    expect(favourites.data?.map((row) => row.recipe.id)).toEqual(["mine"]);
    expect(views.data?.map((row) => row.recipe.id)).toEqual(["mine"]);
  });
});
