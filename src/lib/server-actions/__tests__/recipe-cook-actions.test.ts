import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { journalEntries, journalPhotos } from "@/db/schema.journal";
import { recipeCooks, recipes } from "@/db/schema.recipes";
import {
  deleteJournalEntry,
  saveJournalEntry,
} from "@/lib/server-actions/journal-actions";
import { getRecipeBySlug } from "@/lib/server-actions/recipe-actions";
import {
  getRecipeCookSummary,
  recordRecipeCook,
} from "@/lib/server-actions/recipe-cook-actions";
import { JournalEntryKind } from "@/lib/types";
import type { JournalEntryInput } from "@/lib/types/journal-types";
import { timestampToDay } from "@/lib/utils/journal";

const session = vi.hoisted(() => ({ userId: "user-1" }));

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
    api: { getSession: async () => ({ user: { id: session.userId } }) },
  },
}));
vi.mock("@/lib/file-storage/media-files", async (original) => ({
  ...(await original<typeof import("@/lib/file-storage/media-files")>()),
  storedImageExists: async () => true,
}));
vi.mock("@/lib/utils/request-time-zone", () => ({
  getRequestTimeZone: async () => "America/Toronto",
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const ENTRY_ID = "abcdefghijklmnopqrstu";
const SECOND_ID = "utsrqponmlkjihgfedcba";

const at = (moment: string) => vi.setSystemTime(new Date(moment));
const cooks = () => db.select().from(recipeCooks);
const entries = () => db.select().from(journalEntries);

function finishEntry(
  happenedOn: string | null,
  overrides: Partial<JournalEntryInput> = {},
): JournalEntryInput {
  return {
    id: null,
    kind: JournalEntryKind.COOKED,
    recipes: [{ recipeId: "chili", title: "Chili" }],
    title: null,
    content: "Half the chili",
    rating: 4,
    isPrivate: false,
    happenedOn: happenedOn ?? "",
    photos: [],
    ...overrides,
  };
}

describe("finishing in cook mode", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    at("2026-12-21T23:30:00.000Z");
    session.userId = "user-1";
    await db.delete(journalEntries);
    await db.delete(recipes);
    await db.delete(users);
    await db.insert(users).values([
      { id: "user-1", name: "Ree", email: "ree@example.com" },
      { id: "user-2", name: "Sam", email: "sam@example.com" },
    ]);
    await db.insert(recipes).values({
      id: "chili",
      slug: "chili",
      userId: "user-1",
      title: "Chili",
      isPublic: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("doesn't show someone's private entry as a cook to anyone else", async () => {
    session.userId = "user-2";
    const saved = await saveJournalEntry(
      finishEntry("2026-12-21", { isPrivate: true }),
    );
    expect(saved.success).toBe(true);
    expect(await getRecipeCookSummary("chili")).toMatchObject({
      count: 1,
      people: 1,
      lastCookedBy: { id: "user-2" },
    });

    session.userId = "user-1";
    expect(await getRecipeCookSummary("chili")).toEqual({
      count: 0,
      people: 0,
      lastCookedAt: null,
      lastCookedBy: null,
    });
  });

  it("keeps the cooks of a private recipe from anyone else", async () => {
    await recordRecipeCook("chili");
    await db.update(recipes).set({ isPublic: false });
    session.userId = "user-2";
    expect(await getRecipeCookSummary("chili")).toMatchObject({ count: 0 });
  });

  it("counts only the person's own cooks, once per dinner", async () => {
    await db.insert(recipeCooks).values([
      {
        id: "mine",
        recipeId: "chili",
        userId: "user-1",
        cookedAt: new Date("2026-11-01T23:00:00.000Z"),
      },
      { id: "sams", recipeId: "chili", userId: "user-2" },
    ]);
    expect(await recordRecipeCook("chili")).toMatchObject({
      recorded: true,
      timesCooked: 2,
      cookedOn: "2026-12-21",
    });
    expect(await recordRecipeCook("chili")).toMatchObject({
      recorded: false,
      timesCooked: 2,
      cookedOn: "2026-12-21",
    });
  });

  it.each([
    [
      "the same evening",
      "2026-12-21T23:30:00.000Z",
      "2026-12-21T23:40:00.000Z",
    ],
    [
      "saved after midnight",
      "2026-12-22T04:58:00.000Z",
      "2026-12-22T05:10:00.000Z",
    ],
    [
      "finished after midnight",
      "2026-12-22T05:20:00.000Z",
      "2026-12-22T05:25:00.000Z",
    ],
  ])("doesn't count a second cook: %s", async (_name, finished, saved) => {
    at(finished);
    const { cookedOn } = await recordRecipeCook("chili");
    at(saved);
    const result = await saveJournalEntry(finishEntry(cookedOn), ENTRY_ID);
    expect(result.success).toBe(true);
    expect(await cooks()).toHaveLength(1);
    const [entry] = await entries();
    expect(timestampToDay(entry.happenedAt)).toBe(cookedOn);
  });

  it("keeps the cook when the entry is edited and then deleted", async () => {
    const { cookedOn } = await recordRecipeCook("chili");
    await saveJournalEntry(finishEntry(cookedOn), ENTRY_ID);
    await saveJournalEntry(finishEntry(cookedOn, { id: ENTRY_ID, rating: 2 }));
    expect(await cooks()).toHaveLength(1);
    expect((await deleteJournalEntry(ENTRY_ID)).success).toBe(true);
    expect(await entries()).toHaveLength(0);
    expect(await cooks()).toHaveLength(1);
  });

  it("keeps the cook when it was logged by hand just before", async () => {
    await saveJournalEntry(finishEntry("2026-12-21"), ENTRY_ID);
    await db.update(recipeCooks).set({ cookedAt: new Date() });
    expect(await recordRecipeCook("chili")).toMatchObject({ recorded: false });
    await deleteJournalEntry(ENTRY_ID);
    expect(await cooks()).toHaveLength(1);
  });

  it("updates the entry when a save is sent again", async () => {
    const photo = {
      filename: "dinner.jpg",
      originalName: null,
      mimeType: "image/jpeg",
      fileSize: 1000,
      width: 800,
      height: 600,
    };
    const { cookedOn } = await recordRecipeCook("chili");
    const first = finishEntry(cookedOn, { photos: [photo] });
    await saveJournalEntry(first, ENTRY_ID);
    const again = await saveJournalEntry({ ...first, rating: 5 }, ENTRY_ID);
    expect(again.success).toBe(true);
    expect((await entries()).map((entry) => entry.rating)).toEqual([5]);
    expect(await db.select().from(journalPhotos)).toHaveLength(1);
    expect(await cooks()).toHaveLength(1);
  });

  it("can't use an id to change someone else's entry", async () => {
    await saveJournalEntry(finishEntry("2026-12-21"), ENTRY_ID);
    session.userId = "user-2";
    const result = await saveJournalEntry(
      finishEntry("2026-12-21", { rating: 1 }),
      ENTRY_ID,
    );
    expect(result.success).toBe(false);
    expect((await entries()).map((entry) => entry.rating)).toEqual([4]);
  });

  it("puts shared stars in the recipe's average, private ones only for their author", async () => {
    await saveJournalEntry(finishEntry("2026-12-21"), ENTRY_ID);
    await saveJournalEntry(
      finishEntry("2026-12-20", { rating: 2, isPrivate: true }),
      SECOND_ID,
    );
    expect((await getRecipeBySlug("chili")).data?.averageRating).toBe(3);
    session.userId = "user-2";
    expect((await getRecipeBySlug("chili")).data?.averageRating).toBe(4);
  });
});
