import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { menuCourses, menuItems, menus } from "@/db/schema.menus";
import { recipeIngredients, recipes } from "@/db/schema.recipes";
import {
  getMenuShopping,
  saveShoppingListEdits,
} from "@/lib/server-actions/menu-shopping-actions";
import { getRecipeShopping } from "@/lib/server-actions/recipe-shopping-actions";
import { MenuCourseKind } from "@/lib/types";
import { EMPTY_SHOPPING_EDITS } from "@/lib/utils/shopping-list";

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
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

function recipe(id: string, userId: string, isPublic: boolean) {
  return { id, slug: id, title: id, userId, isPublic, servings: 4 };
}

function menu(id: string, userId: string, isPublic: boolean) {
  return {
    id,
    slug: id,
    title: id,
    userId,
    isPublic,
    eventDate: "2026-12-25",
  };
}

describe("who can open a shopping list", () => {
  beforeEach(async () => {
    await db.delete(menus);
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
    await db.insert(recipeIngredients).values([
      { id: "i1", recipeId: "shared", name: "onions", sortOrder: 0 },
      { id: "i2", recipeId: "sams-secret", name: "saffron", sortOrder: 0 },
      {
        id: "i3",
        recipeId: "shared",
        name: "secret sauce",
        sortOrder: 1,
        linkedRecipeId: "sams-secret",
      },
    ]);
    await db
      .insert(menus)
      .values([
        menu("my-menu", "user-1", false),
        menu("sams-shared", "user-2", true),
        menu("sams-private", "user-2", false),
      ]);
    await db.insert(menuCourses).values({
      id: "c1",
      menuId: "sams-shared",
      kind: Object.values(MenuCourseKind)[0],
      sortOrder: 0,
    });
    await db.insert(menuItems).values([
      {
        id: "m1",
        menuId: "sams-shared",
        courseId: "c1",
        recipeId: "shared",
        title: "Shared dish",
        sortOrder: 0,
      },
      {
        id: "m2",
        menuId: "sams-shared",
        courseId: "c1",
        recipeId: "sams-secret",
        title: "Surprise",
        sortOrder: 1,
      },
    ]);
  });

  it("opens the recipes the person can see and no others", async () => {
    for (const slug of ["mine", "shared"]) {
      const result = await getRecipeShopping(slug);
      expect(result.success && result.data?.recipe.slug).toBe(slug);
    }
    for (const slug of ["sams-secret", "archived", "nowhere"]) {
      expect(await getRecipeShopping(slug)).toEqual({
        success: true,
        data: null,
      });
    }
  });

  it("doesn't open up a hidden linked recipe", async () => {
    const result = await getRecipeShopping("shared");
    const names =
      result.success && result.data?.data.sources.map((line) => line.name);
    expect(names).toEqual(["onions", "secret sauce"]);
  });

  it("opens own and shared menus, and only the owner is told they can edit", async () => {
    const mine = await getMenuShopping("my-menu");
    const shared = await getMenuShopping("sams-shared");
    expect(mine.success && mine.data?.menu.isOwner).toBe(true);
    expect(shared.success && shared.data?.menu.isOwner).toBe(false);
    expect(shared.success && shared.data?.data.uncounted).toEqual(["Surprise"]);
    expect(await getMenuShopping("sams-private")).toEqual({
      success: true,
      data: null,
    });
  });

  it("only saves the owner's edits", async () => {
    const save = (id: string) =>
      saveShoppingListEdits(id, { ...EMPTY_SHOPPING_EDITS, removed: ["egg"] });
    expect((await save("sams-shared")).success).toBe(false);
    expect((await save("my-menu")).success).toBe(true);
  });
});
