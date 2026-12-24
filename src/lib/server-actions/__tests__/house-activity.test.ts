import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import {
  journalEntries,
  journalEntryRecipes,
  journalPhotos,
} from "@/db/schema.journal";
import {
  recipeCooks,
  recipeModifications,
  recipeNotes,
  recipes,
} from "@/db/schema.recipes";
import { getHouseActivity } from "@/lib/server-actions/home-actions";
import { getJournal } from "@/lib/server-actions/journal-actions";
import { JournalEntryKind, JournalFilter } from "@/lib/types";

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

interface EntryOptions {
  id: string;
  userId: string;
  day: string;
  recipeIds: (string | null)[];
  isPrivate: boolean;
}

async function addEntry({
  id,
  userId,
  day,
  recipeIds,
  isPrivate,
}: EntryOptions) {
  await db.insert(journalEntries).values({
    id,
    userId,
    kind:
      recipeIds.length > 0 ? JournalEntryKind.COOKED : JournalEntryKind.NOTE,
    content: `words of ${id}`,
    rating: 4,
    isPrivate,
    happenedAt: new Date(`${day}T12:00:00Z`),
  });
  if (recipeIds.length === 0) return;
  await db.insert(journalEntryRecipes).values(
    recipeIds.map((recipeId, index) => ({
      id: `${id}-${index}`,
      entryId: id,
      recipeId,
      recipeTitle: "Old title",
      sortOrder: index,
    })),
  );
}

async function addCook(id: string, at: string, entryId: string | null = null) {
  await db.insert(recipeCooks).values({
    id,
    recipeId: "chili",
    userId: "sam",
    cookedAt: new Date(at),
    journalEntryId: entryId,
  });
}

const cookIds = async () =>
  (await getHouseActivity(10, 10)).cooks.map((cook) => cook.id);
const everyoneIds = async () =>
  (await getJournal(JournalFilter.EVERYONE)).entries.map((entry) => entry.id);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  viewer.userId = "ree";
  viewer.zone = "UTC";
  await db.delete(recipeCooks);
  await db.delete(journalEntries);
  await db.delete(recipes);
  await db.delete(users);
  await db.insert(users).values([
    { id: "ree", name: "Ree", email: "ree@example.com" },
    { id: "sam", name: "Sam", email: "sam@example.com" },
  ]);
  await db.insert(recipes).values([
    { id: "chili", slug: "chili", title: "Chili", userId: "ree" },
    { id: "soup", slug: "soup", title: "Soup", userId: "ree" },
    {
      id: "secret",
      slug: "secret",
      title: "Secret",
      userId: "sam",
      isPublic: false,
    },
  ]);
});

afterEach(() => {
  vi.useRealTimers();
});

const shared = {
  id: "shared",
  userId: "sam",
  day: "2026-12-19",
  recipeIds: ["chili"],
  isPrivate: false,
};

describe("around the house", () => {
  it("shows a shared cook with its photo, stars and words", async () => {
    await addEntry(shared);
    await db.insert(journalPhotos).values({
      id: "photo",
      entryId: "shared",
      filename: "dinner.jpg",
      mimeType: "image/jpeg",
      fileSize: 1,
      sortOrder: 0,
    });
    const { cooks } = await getHouseActivity(4, 4);
    expect(cooks).toHaveLength(1);
    expect(cooks[0]).toMatchObject({
      actor: { name: "Sam" },
      recipes: [{ slug: "chili", title: "Chili" }],
      day: "2026-12-19",
      rating: 4,
      words: "words of shared",
      photo: "dinner.jpg",
    });
  });

  it("shows one dinner once, however it was counted", async () => {
    await addEntry(shared);
    await addCook("linked", "2026-12-19T12:00:00Z", "shared");
    await addCook("cook-mode", "2026-12-19T18:00:00Z");
    await addCook("past-midnight", "2026-12-20T01:00:00Z");
    expect(await cookIds()).toEqual(["entry-shared"]);
  });

  it("matches the day in the viewer's time zone", async () => {
    viewer.zone = "America/Vancouver";
    await addEntry(shared);
    await addCook("evening", "2026-12-20T03:00:00Z");
    expect(await cookIds()).toEqual(["entry-shared"]);
  });

  it("keeps cook mode dinners on other days", async () => {
    await addEntry(shared);
    await addCook("earlier", "2026-12-15T18:00:00Z");
    await addCook("again", "2026-12-15T21:00:00Z");
    expect(await cookIds()).toEqual(["entry-shared", "cook-again"]);
  });

  it("never shows a private entry, or the cook behind it", async () => {
    await addEntry({ ...shared, isPrivate: true });
    await addCook("linked", "2026-12-19T12:00:00Z", "shared");
    await addCook("older-unlinked", "2026-12-19T18:00:00Z");
    expect(await cookIds()).toEqual([]);
  });

  it("leaves out entries with a recipe the viewer can't see", async () => {
    await addEntry({ ...shared, recipeIds: ["secret"] });
    await addEntry({ ...shared, id: "mixed", recipeIds: ["chili", "secret"] });
    await addEntry({ ...shared, id: "deleted", recipeIds: [null] });
    expect(await cookIds()).toEqual([]);
  });

  it("collapses edits to one count per person and keeps notes private", async () => {
    await db.insert(recipeModifications).values(
      ["chili", "chili", "soup", "secret"].map((recipeId, index) => ({
        id: `edit-${index}`,
        recipeId,
        userId: "sam",
        changeType: "major" as const,
        changeDescription: "Changed the method",
        versionNumber: index + 1,
        createdAt: daysAgo(index),
      })),
    );
    await db.insert(recipeNotes).values(
      [true, false].map((isPrivate) => ({
        id: `note-${isPrivate}`,
        recipeId: "chili",
        userId: "sam",
        content: "More beans",
        isPrivate,
      })),
    );
    const activity = await getHouseActivity(4, 4);
    expect(activity.edits).toEqual([
      { actor: { id: "sam", name: "Sam" }, recipeCount: 2 },
    ]);
    expect(activity.lines.map((line) => line.id)).toEqual(["note-note-false"]);
  });

  it("knows when nobody else lives here", async () => {
    expect((await getHouseActivity(4, 4)).livesAlone).toBe(false);
    await db.delete(recipes);
    const { eq } = await import("drizzle-orm");
    await db.delete(users).where(eq(users.id, "sam"));
    expect((await getHouseActivity(4, 4)).livesAlone).toBe(true);
  });
});

describe("the journal's Everyone view", () => {
  it("shows shared entries from the whole house and nothing private", async () => {
    await addEntry(shared);
    await addEntry({
      ...shared,
      id: "sams-note",
      day: "2026-12-18",
      recipeIds: [],
    });
    await addEntry({ ...shared, id: "sams-private", isPrivate: true });
    await addEntry({ ...shared, id: "hidden-recipe", recipeIds: ["secret"] });
    await addEntry({ ...shared, id: "deleted", recipeIds: [null] });
    await addEntry({ ...shared, id: "mine", userId: "ree", day: "2026-12-17" });
    await addEntry({
      ...shared,
      id: "my-private",
      userId: "ree",
      isPrivate: true,
    });
    expect(await everyoneIds()).toEqual(["shared", "sams-note", "mine"]);
  });

  it("keeps other people's entries out of the viewer's own journal", async () => {
    await addEntry(shared);
    expect((await getJournal(JournalFilter.ALL)).entries).toEqual([]);
  });
});
