import { asc } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { menuCourses, menuItems, menus } from "@/db/schema.menus";
import { recipes } from "@/db/schema.recipes";
import {
  addRecipeToMenu,
  getRecipeMenuOptions,
} from "@/lib/server-actions/recipe-menu-actions";
import { MenuCourseKind } from "@/lib/types";
import { shiftDay } from "@/lib/utils/menus";

vi.mock("@/db", async () => {
  const { default: Database } = await import("better-sqlite3");
  const { drizzle } = await import("drizzle-orm/better-sqlite3");
  const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
  const schema = await import("@/db/schema");
  const testDb = drizzle(new Database(":memory:"), { schema });
  migrate(testDb, { migrationsFolder: "./src/db/migrations" });
  return { db: testDb };
});
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/utils/request-time-zone", () => ({
  getRequestTimeZone: async () => "UTC",
}));
vi.mock("@/lib/server-actions/base", () => ({
  getAuthenticatedUser: async () => ({ id: "sam" }),
}));

const today = new Date().toISOString().slice(0, 10);

function menu(id: string, userId: string, offset: number) {
  return {
    id,
    slug: id,
    title: id,
    userId,
    isPublic: true,
    guestCount: 8,
    eventDate: shiftDay(today, offset),
  };
}

describe("adding a recipe to a menu", () => {
  beforeEach(async () => {
    await db.delete(menus);
    await db.delete(recipes);
    await db.delete(users);
    await db.insert(users).values([
      { id: "sam", name: "Sam", email: "sam@example.com" },
      { id: "priya", name: "Priya", email: "priya@example.com" },
    ]);
    await db.insert(recipes).values([
      {
        id: "chili",
        slug: "chili",
        title: "Chili",
        userId: "priya",
        isPublic: true,
      },
      {
        id: "secret",
        slug: "secret",
        title: "Secret",
        userId: "priya",
        isPublic: false,
      },
    ]);
    await db
      .insert(menus)
      .values([
        menu("later", "sam", 20),
        menu("tonight", "sam", 0),
        menu("past", "sam", -1),
        menu("priyas", "priya", 5),
      ]);
  });

  it("offers only the person's own menus from today on, soonest first", async () => {
    const { menus: options } = await getRecipeMenuOptions("chili");
    expect(options.map((option) => option.id)).toEqual(["tonight", "later"]);
  });

  it("starts the course when needed and reuses it after", async () => {
    const add = (kind: MenuCourseKind) =>
      addRecipeToMenu("chili", "later", kind);
    expect((await add(MenuCourseKind.MAIN)).success).toBe(true);
    expect((await add(MenuCourseKind.MAIN)).success).toBe(false);
    expect((await add(MenuCourseKind.SIDE)).success).toBe(true);

    expect(await db.select().from(menuCourses)).toHaveLength(2);
    const items = await db.select().from(menuItems).orderBy(asc(menuItems.id));
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      recipeId: "chili",
      title: "Chili",
      servings: 8,
    });
    const { menus: options } = await getRecipeMenuOptions("chili");
    expect(options[1].coursesWithRecipe).toEqual([
      MenuCourseKind.MAIN,
      MenuCourseKind.SIDE,
    ]);
  });

  it("refuses someone else's menu and recipes the person can't see", async () => {
    const kind = MenuCourseKind.MAIN;
    expect((await addRecipeToMenu("chili", "priyas", kind)).success).toBe(
      false,
    );
    expect((await addRecipeToMenu("secret", "later", kind)).success).toBe(
      false,
    );
    expect(await db.select().from(menuCourses)).toHaveLength(0);
  });
});
