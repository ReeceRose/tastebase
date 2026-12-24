import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { journalEntries, journalEntryRecipes } from "@/db/schema.journal";
import { menus, menuTasks } from "@/db/schema.menus";
import { recipeCooks, recipes } from "@/db/schema.recipes";
import {
  getDinnerPicks,
  getForgottenRecipes,
  getLatestFromHouse,
  getNextMenu,
} from "@/lib/server-actions/home-actions";
import { DinnerReason, JournalEntryKind } from "@/lib/types";

vi.mock("@/db", async () => {
  const { default: Database } = await import("better-sqlite3");
  const { drizzle } = await import("drizzle-orm/better-sqlite3");
  const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
  const schema = await import("@/db/schema");

  const testDb = drizzle(new Database(":memory:"), { schema });
  migrate(testDb, { migrationsFolder: "./src/db/migrations" });
  return { db: testDb };
});

const viewer = vi.hoisted(() => ({ userId: "ree", zone: "UTC" }));

vi.mock("@/lib/auth/auth", () => ({
  auth: {
    api: { getSession: async () => ({ user: { id: viewer.userId } }) },
  },
}));

vi.mock("@/lib/utils/request-time-zone", () => ({
  getRequestTimeZone: async () => viewer.zone,
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const NOW = new Date("2026-12-20T18:00:00Z");
const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY_MS);

type NewRecipe = typeof recipes.$inferInsert;

function recipe(id: string, userId: string, extra: Partial<NewRecipe> = {}) {
  return {
    id,
    slug: id,
    title: id,
    userId,
    isPublic: true,
    createdAt: daysAgo(200),
    ...extra,
  };
}

async function cook(recipeId: string, userId: string, days: number) {
  await db.insert(recipeCooks).values({
    id: `${recipeId}-${userId}-${days}`,
    recipeId,
    userId,
    cookedAt: daysAgo(days),
  });
}

const pickIds = async (round = 0) =>
  (await getDinnerPicks(round)).picks.map((pick) => pick.recipe.id);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  viewer.userId = "ree";
  viewer.zone = "UTC";
  await db.delete(menus);
  await db.delete(journalEntries);
  await db.delete(recipes);
  await db.delete(users);
  await db.insert(users).values([
    { id: "ree", name: "Ree", email: "ree@example.com" },
    { id: "sam", name: "Sam", email: "sam@example.com" },
  ]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("dinner picks", () => {
  it("gives one pick for each reason", async () => {
    await db
      .insert(recipes)
      .values([
        recipe("quick", "ree", { cookTimeMinutes: 20 }),
        recipe("chili", "ree", { cookTimeMinutes: 55 }),
        recipe("orzo", "sam", { cookTimeMinutes: 45, createdAt: daysAgo(9) }),
        recipe("plain", "ree", { cookTimeMinutes: 90 }),
      ]);
    await cook("chili", "ree", 60);
    await cook("chili", "ree", 90);

    const { picks } = await getDinnerPicks(0);
    expect(picks.map((pick) => [pick.recipe.id, pick.reason])).toEqual([
      ["quick", DinnerReason.QUICK],
      ["chili", DinnerReason.OLD_FAVOURITE],
      ["orzo", DinnerReason.NEW_FROM_HOUSE],
    ]);
  });

  it("gives a shared candidate to the slot that needs it", async () => {
    await db
      .insert(recipes)
      .values([
        recipe("both", "sam", { cookTimeMinutes: 10, createdAt: daysAgo(2) }),
        recipe("quick", "ree", { cookTimeMinutes: 10 }),
        recipe("other", "ree"),
      ]);
    const { picks } = await getDinnerPicks(0);
    expect(picks[0].recipe.id).toBe("quick");
    expect(picks[2].recipe.id).toBe("both");
  });

  it("works with no recipes, one and two", async () => {
    expect(await pickIds()).toEqual([]);
    await db.insert(recipes).values(recipe("one", "ree"));
    expect(await pickIds()).toEqual(["one"]);
    await db.insert(recipes).values(recipe("two", "ree"));
    const result = await getDinnerPicks(0);
    expect(result.picks.map((pick) => pick.recipe.id).sort()).toEqual([
      "one",
      "two",
    ]);
    expect(result.nextRound).toBeNull();
  });

  it("holds all day, even after something is cooked, and changes by day", async () => {
    const many = Array.from({ length: 40 }, (_, i) =>
      recipe(`r${i}`, i % 2 ? "ree" : "sam", { cookTimeMinutes: 10 + i }),
    );
    await db.insert(recipes).values(many);
    const first = await pickIds();
    await cook(first[0], "ree", 0);
    vi.setSystemTime(new Date("2026-12-20T23:50:00Z"));
    const later = await getDinnerPicks(0);
    expect(later.picks.map((pick) => pick.recipe.id)).toEqual(first);
    expect(later.picks[0].madeToday).toBe(true);

    const others = new Set<string>();
    for (const day of [21, 22, 23]) {
      vi.setSystemTime(new Date(`2026-12-${day}T12:00:00Z`));
      others.add((await pickIds()).join());
    }
    expect(others).not.toEqual(new Set([first.join()]));
  });

  it("changes day at the viewer's midnight, not the server's", async () => {
    viewer.zone = "America/Vancouver";
    vi.setSystemTime(new Date("2026-12-21T05:00:00Z"));
    expect((await getDinnerPicks(0)).today).toBe("2026-12-20");
  });

  it("works through the collection without repeats, then starts over", async () => {
    await db
      .insert(recipes)
      .values(Array.from({ length: 7 }, (_, i) => recipe(`r${i}`, "ree")));
    const rounds = [await pickIds(0), await pickIds(1), await pickIds(2)];
    expect(new Set([...rounds[0], ...rounds[1]]).size).toBe(6);
    expect(new Set(rounds.flat()).size).toBe(7);
    expect(new Set(rounds[2]).size).toBe(3);
    expect((await getDinnerPicks(2)).nextRound).toBe(0);
    expect(await pickIds(3)).toEqual(rounds[0]);
  });

  it("never picks archived recipes or other people's private ones", async () => {
    await db
      .insert(recipes)
      .values([
        recipe("gone", "ree", { isArchived: true }),
        recipe("secret", "sam", { isPublic: false }),
        recipe("mine", "ree", { isPublic: false }),
      ]);
    expect(await pickIds()).toEqual(["mine"]);
  });

  it("leaves the picks out of the tiles below", async () => {
    await db
      .insert(recipes)
      .values(Array.from({ length: 5 }, (_, i) => recipe(`r${i}`, "sam")));
    const picked = await pickIds();
    const tiles = await getLatestFromHouse(8, 0);
    expect(tiles.recipes).toHaveLength(2);
    expect(tiles.recipes.some((item) => picked.includes(item.id))).toBe(false);
  });
});

describe("not made in a while", () => {
  it("leaves out anything made in the last month", async () => {
    await db
      .insert(recipes)
      .values([recipe("old", "ree"), recipe("recent", "ree")]);
    await cook("old", "ree", 40);
    await cook("recent", "ree", 40);
    await cook("recent", "sam", 1);
    const forgotten = await getForgottenRecipes(5);
    expect(forgotten.map((item) => item.id)).toEqual(["old"]);
  });

  it("doesn't give away someone's private cook", async () => {
    await db.insert(recipes).values(recipe("old", "ree"));
    await cook("old", "ree", 40);
    await cook("old", "sam", 1);
    await db.insert(journalEntries).values({
      id: "private",
      userId: "sam",
      kind: JournalEntryKind.COOKED,
      isPrivate: true,
      happenedAt: new Date("2026-12-19T12:00:00Z"),
    });
    await db.insert(journalEntryRecipes).values({
      id: "link",
      entryId: "private",
      recipeId: "old",
      recipeTitle: "old",
      sortOrder: 0,
    });
    const [item] = await getForgottenRecipes(5);
    expect(item.lastViewedAt).toEqual(daysAgo(40));
  });
});

describe("the next menu", () => {
  const menu = (
    id: string,
    userId: string,
    eventDate: string,
    isPublic = false,
  ) => ({
    id,
    slug: id,
    title: id,
    userId,
    eventDate,
    isPublic,
  });
  const task = (
    id: string,
    menuId: string,
    dayOffset: number,
    done = false,
  ) => ({
    id,
    menuId,
    label: id,
    dayOffset,
    done,
    sortOrder: 0,
  });

  it("shows the nearest one with what's left to do today", async () => {
    await db
      .insert(menus)
      .values([
        menu("past", "ree", "2026-12-19"),
        menu("christmas", "ree", "2026-12-25"),
        menu("far", "ree", "2027-01-20"),
      ]);
    await db
      .insert(menuTasks)
      .values([
        task("cranberry", "christmas", -5),
        task("done", "christmas", -5, true),
        task("tomorrow", "christmas", -4),
      ]);
    const next = await getNextMenu();
    expect(next?.id).toBe("christmas");
    expect(next?.isOwner).toBe(true);
    expect(next?.tasks.map((item) => item.id)).toEqual(["cranberry"]);
  });

  it("includes shared menus as someone else's, never private ones", async () => {
    await db.insert(menus).values(menu("hidden", "sam", "2026-12-21"));
    expect(await getNextMenu()).toBeNull();
    await db.insert(menus).values(menu("shared", "sam", "2026-12-22", true));
    expect(await getNextMenu()).toMatchObject({ id: "shared", isOwner: false });
  });

  it("puts the viewer's own prep for today ahead of a nearer shared menu", async () => {
    await db
      .insert(menus)
      .values([
        menu("shared", "sam", "2026-12-21", true),
        menu("mine", "ree", "2026-12-25"),
      ]);
    expect((await getNextMenu())?.id).toBe("shared");
    await db.insert(menuTasks).values(task("cranberry", "mine", -5, true));
    expect((await getNextMenu())?.id).toBe("mine");
  });
});
