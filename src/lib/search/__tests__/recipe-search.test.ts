import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { journalEntries, journalEntryRecipes } from "@/db/schema.journal";
import {
  recipeIngredients,
  recipeInstructions,
  recipeNotes,
  recipes,
  recipeTagRelations,
  recipeTags,
} from "@/db/schema.recipes";
import { averageRatingFor } from "@/lib/search/recipe-ratings";
import { searchRecipes } from "@/lib/search/recipe-search";
import { parseSearchTerms } from "@/lib/search/recipe-text-search";
import { JournalEntryKind, SortOrder } from "@/lib/types";

vi.mock("@/db", async () => {
  const { default: Database } = await import("better-sqlite3");
  const { drizzle } = await import("drizzle-orm/better-sqlite3");
  const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
  const schema = await import("@/db/schema");

  const testDb = drizzle(new Database(":memory:"), { schema });
  migrate(testDb, { migrationsFolder: "./src/db/migrations" });
  return { db: testDb };
});

async function seed() {
  await db.delete(recipes);
  await db.delete(recipeTags);
  await db.delete(users);
  await db.insert(users).values([
    { id: "user-1", name: "One", email: "one@example.com" },
    { id: "user-2", name: "Two", email: "two@example.com" },
  ]);
  await db.insert(recipes).values([
    {
      id: "plain",
      userId: "user-1",
      slug: "chicken-rice",
      title: "Chicken and Rice",
      isPublic: true,
      sourceUrl: "https://www.seriouseats.com/chicken-rice",
      createdAt: new Date("2026-01-01"),
    },
    {
      id: "spicy",
      userId: "user-1",
      slug: "spicy-rice",
      title: "Spicy Rice with Grilled Chicken",
      isPublic: true,
      createdAt: new Date("2026-01-02"),
    },
    {
      id: "steps",
      userId: "user-1",
      slug: "stock",
      title: "Stock",
      isPublic: true,
      createdAt: new Date("2026-01-03"),
    },
    {
      id: "private",
      userId: "user-2",
      slug: "secret-chicken",
      title: "Secret Chicken",
      isPublic: false,
      createdAt: new Date("2026-01-04"),
    },
    {
      id: "percent",
      userId: "user-1",
      slug: "dark-chocolate",
      title: "70% Dark Chocolate Tart",
      isPublic: true,
      createdAt: new Date("2026-01-05"),
    },
  ]);
  await db.insert(recipeIngredients).values({
    id: "ingredient-1",
    recipeId: "spicy",
    name: "garlic",
    sortOrder: 0,
  });
  await db.insert(recipeInstructions).values({
    id: "instruction-1",
    recipeId: "steps",
    stepNumber: 1,
    instruction: "Simmer the chicken bones and rice water for an hour.",
  });
  await db.insert(recipeTags).values({ id: "tag-1", name: "weeknight" });
  await db
    .insert(recipeTagRelations)
    .values({ recipeId: "plain", tagId: "tag-1" });
}

async function search(query: string) {
  const result = await searchRecipes("user-1", {
    query,
    sortBy: "relevance",
    sortOrder: SortOrder.DESC,
    limit: 20,
    offset: 0,
  });
  return result.ids;
}

describe("parseSearchTerms", () => {
  it("drops filler words and lone punctuation", () => {
    expect(parseSearchTerms("mac & cheese")).toEqual(["mac", "cheese"]);
    expect(parseSearchTerms("mac and cheese")).toEqual(["mac", "cheese"]);
    expect(parseSearchTerms(" chicken, rice! ")).toEqual(["chicken", "rice"]);
  });

  it("keeps what it can when nothing else is left", () => {
    expect(parseSearchTerms("the")).toEqual(["the"]);
    expect(parseSearchTerms("&")).toEqual(["&"]);
    expect(parseSearchTerms("   ")).toEqual([]);
  });

  it("limits how many words it uses", () => {
    const words = Array.from({ length: 2000 }, (_, i) => `word${i}`);
    expect(parseSearchTerms(words.join(" "))).toHaveLength(12);
  });
});

describe("searchRecipes text search", () => {
  it("finds words in any order, with title matches first", async () => {
    await seed();

    expect(await search("chicken rice")).toEqual(["spicy", "plain", "steps"]);
    expect(await search("rice chicken")).toEqual(["spicy", "plain", "steps"]);
  });

  it("requires every word", async () => {
    await seed();

    expect(await search("chicken garlic")).toEqual(["spicy"]);
    expect(await search("chicken lemon")).toEqual([]);
  });

  it("searches ingredients, steps, tags and source", async () => {
    await seed();

    expect(await search("garlic")).toEqual(["spicy"]);
    expect(await search("simmer")).toEqual(["steps"]);
    expect(await search("weeknight")).toEqual(["plain"]);
    expect(await search("seriouseats")).toEqual(["plain"]);
  });

  it("matches part of a word regardless of case", async () => {
    await seed();

    expect(await search("CHICK")).toEqual(["spicy", "plain", "steps"]);
  });

  it("treats LIKE wildcards as plain text", async () => {
    await seed();

    expect(await search("70%")).toEqual(["percent"]);
    expect(await search("%")).toEqual(["percent"]);
    expect(await search("_")).toEqual([]);
  });

  it("doesn't return another person's private recipes", async () => {
    await seed();

    expect(await search("secret")).toEqual([]);
  });
});

describe("searchRecipes results", () => {
  const base = {
    sortBy: "createdAt",
    sortOrder: SortOrder.DESC,
    limit: 20,
    offset: 0,
  } as const;

  it("returns a page of ids and the full total", async () => {
    await seed();

    const result = await searchRecipes("user-1", { ...base, limit: 2 });

    expect(result).toEqual({ ids: ["percent", "steps"], total: 4 });
  });

  it("finds nothing for an empty set of ids or an unknown tag", async () => {
    await seed();

    expect(await searchRecipes("user-1", { ...base, recipeIds: [] })).toEqual({
      ids: [],
      total: 0,
    });
    expect(await searchRecipes("user-1", { ...base, tags: ["no"] })).toEqual({
      ids: [],
      total: 0,
    });
    expect(
      (await searchRecipes("user-1", { ...base, tags: ["weeknight"] })).ids,
    ).toEqual(["plain"]);
  });

  it("leaves other people's private ratings out of the rating sort", async () => {
    await seed();
    await db.insert(recipeNotes).values([
      {
        id: "shared-rating",
        recipeId: "plain",
        userId: "user-1",
        content: "Good",
        rating: 4,
        isPrivate: false,
      },
      {
        id: "own-private-rating",
        recipeId: "steps",
        userId: "user-1",
        content: "Fine",
        rating: 3,
        isPrivate: true,
      },
      {
        id: "their-private-rating",
        recipeId: "steps",
        userId: "user-2",
        content: "Secretly the best",
        rating: 5,
        isPrivate: true,
      },
      {
        id: "their-only-private-rating",
        recipeId: "spicy",
        userId: "user-2",
        content: "Also great",
        rating: 5,
        isPrivate: true,
      },
    ]);
    const byRating = { ...base, sortBy: "averageRating" } as const;

    const mine = await searchRecipes("user-1", byRating);
    const theirs = await searchRecipes("user-2", byRating);

    expect(mine.ids.slice(0, 2)).toEqual(["plain", "steps"]);
    expect(theirs.ids.slice(0, 3)).toEqual(
      expect.arrayContaining(["spicy", "steps", "plain"]),
    );
    expect(theirs.ids[2]).toBe("plain");
  });

  it("counts cook log ratings, leaving out private and shared-meal ones", async () => {
    await seed();
    const rated = (
      id: string,
      userId: string,
      rating: number,
      isPrivate: boolean,
    ) => ({
      id,
      userId,
      rating,
      isPrivate,
      kind: JournalEntryKind.COOKED as const,
      happenedAt: new Date("2026-01-10T12:00:00.000Z"),
    });
    const link = (entryId: string, recipeId: string) => ({
      id: `${entryId}-${recipeId}`,
      entryId,
      recipeId,
      recipeTitle: recipeId,
      sortOrder: 0,
    });
    await db.insert(recipeNotes).values({
      id: "note",
      recipeId: "plain",
      userId: "user-1",
      content: "Fine",
      rating: 2,
      isPrivate: false,
    });
    await db
      .insert(journalEntries)
      .values([
        rated("shared", "user-2", 5, false),
        rated("their-private", "user-2", 5, true),
        rated("meal", "user-2", 1, false),
      ]);
    await db
      .insert(journalEntryRecipes)
      .values([
        link("shared", "plain"),
        link("their-private", "spicy"),
        link("meal", "plain"),
        link("meal", "steps"),
      ]);

    const averages = async (userId: string) => {
      const rows = await db
        .select({ id: recipes.id, average: averageRatingFor(userId) })
        .from(recipes)
        .innerJoin(users, eq(recipes.userId, users.id));
      return new Map(rows.map((row) => [row.id, row.average]));
    };
    const mine = await averages("user-1");
    expect(mine.get("plain")).toBe(3.5);
    expect(mine.get("spicy")).toBeNull();
    expect(mine.get("steps")).toBeNull();
    expect((await averages("user-2")).get("spicy")).toBe(5);

    const byRating = { ...base, sortBy: "averageRating" } as const;
    expect((await searchRecipes("user-1", byRating)).ids[0]).toBe("plain");
    expect((await searchRecipes("user-2", byRating)).ids.slice(0, 2)).toEqual([
      "spicy",
      "plain",
    ]);
  });
});
