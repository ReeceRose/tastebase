import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { menuCourses, menuItems, menus } from "@/db/schema.menus";
import { searchMenus } from "@/lib/search/menu-search";
import { MenuCourseKind } from "@/lib/types";

vi.mock("@/db", async () => {
  const { default: Database } = await import("better-sqlite3");
  const { drizzle } = await import("drizzle-orm/better-sqlite3");
  const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
  const schema = await import("@/db/schema");
  const testDb = drizzle(new Database(":memory:"), { schema });
  migrate(testDb, { migrationsFolder: "./src/db/migrations" });
  return { db: testDb };
});

async function addMenu(
  id: string,
  title: string,
  userId: string,
  isPublic: boolean,
  eventDate: string,
  dishes: string[],
) {
  await db
    .insert(menus)
    .values({ id, slug: id, title, userId, isPublic, eventDate });
  await db.insert(menuCourses).values({
    id: `${id}-main`,
    menuId: id,
    kind: MenuCourseKind.MAIN,
    sortOrder: 0,
  });
  await db.insert(menuItems).values(
    dishes.map((dish, index) => ({
      id: `${id}-${index}`,
      menuId: id,
      courseId: `${id}-main`,
      title: dish,
      sortOrder: index,
    })),
  );
}

const find = async (query: string) =>
  (await searchMenus("sam", query, 4)).map((menu) => menu.id);

describe("searchMenus", () => {
  beforeEach(async () => {
    await db.delete(menus);
    await db.delete(users);
    await db.insert(users).values([
      { id: "sam", name: "Sam", email: "sam@example.com" },
      { id: "priya", name: "Priya", email: "priya@example.com" },
    ]);
    await addMenu("xmas", "Christmas dinner", "sam", false, "2026-12-25", [
      "Roast turkey",
      "Gravy",
    ]);
    await addMenu("shared", "Thanksgiving", "priya", true, "2027-10-11", [
      "Turkey pie",
    ]);
    await addMenu(
      "secret",
      "Christmas surprise",
      "priya",
      false,
      "2026-12-24",
      ["Turkey soup"],
    );
  });

  it("finds a menu by name, in any case", async () => {
    expect(await find("christmas")).toEqual(["xmas"]);
  });

  it("finds own and shared menus by dish, never someone's private one", async () => {
    expect(await find("turkey")).toEqual(["shared", "xmas"]);
  });

  it("needs every word, from the name or the dishes", async () => {
    expect(await find("christmas turkey")).toEqual(["xmas"]);
    expect(await find("christmas pie")).toEqual([]);
  });

  it("puts menus named for the search first and says which dish matched", async () => {
    await addMenu("turkey", "Turkey night", "sam", false, "2020-01-01", [
      "Peas",
    ]);
    const found = await searchMenus("sam", "turkey", 4);
    expect(found.map((menu) => [menu.id, menu.matchedDish])).toEqual([
      ["turkey", null],
      ["shared", "Turkey pie"],
      ["xmas", "Roast turkey"],
    ]);
  });

  it("treats wildcards as text and an empty search as nothing", async () => {
    expect(await find("%")).toEqual([]);
    expect(await find(" ")).toEqual([]);
  });
});
