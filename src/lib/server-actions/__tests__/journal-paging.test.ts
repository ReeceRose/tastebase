import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { journalEntries, journalPhotos } from "@/db/schema.journal";
import { getJournal } from "@/lib/server-actions/journal-actions";
import {
  getJournalPhotos,
  getYearReview,
} from "@/lib/server-actions/journal-lookback-actions";
import { getMonthReview } from "@/lib/server-actions/journal-month-actions";
import { JournalEntryKind, JournalFilter } from "@/lib/types";
import { dayToTimestamp, JOURNAL_PAGE_SIZE } from "@/lib/utils/journal";
import { WALL_PHOTO_PAGE_SIZE } from "@/lib/utils/journal-lookback";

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

const CREATED_AT = new Date("2025-06-02T00:00:00.000Z");
const ENTRY_COUNT = 350;

// Every entry shares a day and a save time, so only the id can order them
async function addEntries(count: number, userId = "user-1") {
  const rows = Array.from({ length: count }, (_, i) => ({
    id: `${userId}-${String((i * 13) % count).padStart(4, "0")}`,
    userId,
    kind: i % 2 === 0 ? JournalEntryKind.NOTE : JournalEntryKind.COOKED,
    happenedAt: dayToTimestamp("2025-06-01"),
    createdAt: CREATED_AT,
  }));
  await db.insert(journalEntries).values(rows);
  await db.insert(journalPhotos).values(
    rows.map((row) => ({
      id: `photo-${row.id}`,
      entryId: row.id,
      filename: `${row.id}.jpg`,
      mimeType: "image/jpeg",
      fileSize: 1,
      sortOrder: 0,
    })),
  );
}

describe("a long journal", () => {
  beforeEach(async () => {
    await db.delete(journalEntries);
    await db.delete(users);
    await db.insert(users).values([
      { id: "user-1", name: "Ree", email: "ree@example.com" },
      { id: "user-2", name: "Sam", email: "sam@example.com" },
    ]);
  });

  it("pages through every entry, keeping the ones already shown", async () => {
    await addEntries(JOURNAL_PAGE_SIZE * 2 + 1);

    const first = await getJournal(JournalFilter.ALL, 1);
    const second = await getJournal(JournalFilter.ALL, 2);
    const third = await getJournal(JournalFilter.ALL, 3);
    const ids = third.entries.map((entry) => entry.id);

    expect(first.entries).toHaveLength(JOURNAL_PAGE_SIZE);
    expect([first.hasMore, second.hasMore, third.hasMore]).toEqual([
      true,
      true,
      false,
    ]);
    expect(ids).toEqual([...ids].sort().reverse());
    expect(new Set(ids).size).toBe(JOURNAL_PAGE_SIZE * 2 + 1);
    expect(second.entries.map((entry) => entry.id)).toEqual(
      ids.slice(0, JOURNAL_PAGE_SIZE * 2),
    );
  });

  it("has no next page when the last one is exactly full", async () => {
    await addEntries(JOURNAL_PAGE_SIZE);
    const journal = await getJournal(JournalFilter.ALL, 1);
    expect(journal.entries).toHaveLength(JOURNAL_PAGE_SIZE);
    expect(journal.hasMore).toBe(false);
  });

  it("pages through every photo in a steady order", async () => {
    await addEntries(WALL_PHOTO_PAGE_SIZE + 5);
    const first = await getJournalPhotos(1);
    const second = await getJournalPhotos(2);
    expect(first.photos).toHaveLength(WALL_PHOTO_PAGE_SIZE);
    expect(first.hasMore).toBe(true);
    expect(second.photos).toHaveLength(WALL_PHOTO_PAGE_SIZE + 5);
    expect(second.hasMore).toBe(false);
    expect(second.photos.slice(0, WALL_PHOTO_PAGE_SIZE)).toEqual(first.photos);
  });

  it("counts every entry in the year and month totals", async () => {
    await addEntries(ENTRY_COUNT);
    await addEntries(3, "user-2");
    await db.insert(journalEntries).values({
      id: "other-year",
      userId: "user-1",
      kind: JournalEntryKind.NOTE,
      happenedAt: dayToTimestamp("2024-12-31"),
    });

    const totals = { photos: ENTRY_COUNT, notes: ENTRY_COUNT / 2 };
    expect((await getYearReview(2025))?.totals).toMatchObject(totals);
    expect((await getMonthReview(2025, 6))?.totals).toMatchObject(totals);
  });

  it("picks the year's best from all its entries", async () => {
    await addEntries(ENTRY_COUNT);
    await db.insert(journalEntries).values(
      [
        { id: "four", rating: 4, day: "2025-01-04" },
        { id: "five", rating: 5, day: "2025-01-02" },
        { id: "five-photo", rating: 5, day: "2025-01-01" },
        { id: "four-older", rating: 4, day: "2025-01-03" },
        { id: "three", rating: 3, day: "2025-01-05" },
      ].map(({ day, ...entry }) => ({
        ...entry,
        userId: "user-1",
        kind: JournalEntryKind.COOKED,
        happenedAt: dayToTimestamp(day),
      })),
    );
    await db.insert(journalPhotos).values({
      id: "best-photo",
      entryId: "five-photo",
      filename: "best.jpg",
      mimeType: "image/jpeg",
      fileSize: 1,
      sortOrder: 0,
    });

    const review = await getYearReview(2025);
    expect(review?.highlights.map((entry) => entry.id)).toEqual([
      "five-photo",
      "five",
      "four",
    ]);
  });
});
