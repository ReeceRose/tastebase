import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  lte,
  min,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import {
  journalEntries,
  journalEntryRecipes,
  journalPhotos,
} from "@/db/schema.journal";
import { recipeCooks, recipes } from "@/db/schema.recipes";
import { visibleTo } from "@/lib/search/recipe-summaries";
import { JournalEntryKind } from "@/lib/types";
import type { CookMoment } from "@/lib/types/journal-lookback-types";
import type {
  JournalEntry,
  JournalEntryRecipe,
  JournalPhoto,
  JournalTotals,
} from "@/lib/types/journal-types";
import { toJournalEntryKind } from "@/lib/utils/journal";

// The id settles entries saved for the same day in the same second, so paging
// never repeats or skips one.
export const NEWEST_ENTRY_FIRST: SQL[] = [
  desc(journalEntries.happenedAt),
  desc(journalEntries.createdAt),
  desc(journalEntries.id),
];

// Recipes for each entry, with current titles where the viewer can see them
export async function loadEntryRecipes(
  userId: string,
  entryIds: string[],
): Promise<Map<string, JournalEntryRecipe[]>> {
  const byEntry = new Map<string, JournalEntryRecipe[]>();
  if (entryIds.length === 0) return byEntry;
  const rows = await db
    .select({
      entryId: journalEntryRecipes.entryId,
      authorId: journalEntries.userId,
      recipeId: journalEntryRecipes.recipeId,
      recipeTitle: journalEntryRecipes.recipeTitle,
      slug: recipes.slug,
      title: recipes.title,
      swatch: recipes.swatch,
    })
    .from(journalEntryRecipes)
    .innerJoin(
      journalEntries,
      eq(journalEntryRecipes.entryId, journalEntries.id),
    )
    .leftJoin(
      recipes,
      and(eq(journalEntryRecipes.recipeId, recipes.id), visibleTo(userId)),
    )
    .where(inArray(journalEntryRecipes.entryId, entryIds))
    .orderBy(asc(journalEntryRecipes.sortOrder));
  for (const row of rows) {
    const list = byEntry.get(row.entryId) ?? [];
    // The recipe still exists but this person can't see it
    const hidden =
      row.recipeId !== null && row.slug === null && row.authorId !== userId;
    list.push({
      recipeId: hidden ? null : row.recipeId,
      slug: row.slug,
      title: hidden ? "A private recipe" : (row.title ?? row.recipeTitle),
      swatch: row.slug ? row.swatch : null,
    });
    byEntry.set(row.entryId, list);
  }
  return byEntry;
}

// Entries linked to a recipe, for use inside a where clause
export function entriesWithRecipe(recipeId: string): SQL {
  return inArray(
    journalEntries.id,
    db
      .select({ id: journalEntryRecipes.entryId })
      .from(journalEntryRecipes)
      .where(eq(journalEntryRecipes.recipeId, recipeId)),
  );
}

export async function loadJournalEntries(
  userId: string,
  where: SQL,
  limit: number,
): Promise<JournalEntry[]> {
  const rows = await db
    .select({ entry: journalEntries, authorName: users.name })
    .from(journalEntries)
    .innerJoin(users, eq(journalEntries.userId, users.id))
    .where(where)
    .orderBy(...NEWEST_ENTRY_FIRST)
    .limit(limit);

  if (rows.length === 0) return [];
  const entryIds = rows.map((row) => row.entry.id);

  const [photos, recipesByEntry] = await Promise.all([
    db
      .select()
      .from(journalPhotos)
      .where(inArray(journalPhotos.entryId, entryIds))
      .orderBy(asc(journalPhotos.sortOrder), asc(journalPhotos.id)),
    loadEntryRecipes(userId, entryIds),
  ]);
  const photosByEntry = new Map<string, JournalPhoto[]>();
  for (const photo of photos) {
    const list = photosByEntry.get(photo.entryId) ?? [];
    list.push(photo);
    photosByEntry.set(photo.entryId, list);
  }

  return rows.map(({ entry, authorName }) => ({
    id: entry.id,
    kind: toJournalEntryKind(entry.kind),
    userId: entry.userId,
    authorName,
    recipes: recipesByEntry.get(entry.id) ?? [],
    title: entry.title,
    content: entry.content,
    rating: entry.rating,
    isPrivate: entry.isPrivate,
    happenedAt: entry.happenedAt,
    photos: photosByEntry.get(entry.id) ?? [],
  }));
}

// Counted in the database, so totals cover every entry however many there are
export async function countJournalTotals(where: SQL): Promise<JournalTotals> {
  const [[notes], [photos]] = await Promise.all([
    db
      .select({ value: count() })
      .from(journalEntries)
      .where(and(where, eq(journalEntries.kind, JournalEntryKind.NOTE))),
    db
      .select({ value: count() })
      .from(journalPhotos)
      .innerJoin(journalEntries, eq(journalPhotos.entryId, journalEntries.id))
      .where(where),
  ]);
  return { notes: notes?.value ?? 0, photos: photos?.value ?? 0 };
}

export async function loadUserCooks(
  userId: string,
  from: Date,
  to: Date,
): Promise<CookMoment[]> {
  return db
    .select({ recipeId: recipeCooks.recipeId, cookedAt: recipeCooks.cookedAt })
    .from(recipeCooks)
    .where(
      and(
        eq(recipeCooks.userId, userId),
        gte(recipeCooks.cookedAt, from),
        lte(recipeCooks.cookedAt, to),
      ),
    )
    .orderBy(asc(recipeCooks.cookedAt));
}

// Years from the first thing logged to now, newest first
export async function journalYears(
  userId: string,
  year: number,
): Promise<number[]> {
  const [[cooks], [entries]] = await Promise.all([
    db
      .select({ first: min(recipeCooks.cookedAt) })
      .from(recipeCooks)
      .where(eq(recipeCooks.userId, userId)),
    db
      .select({ first: min(journalEntries.happenedAt) })
      .from(journalEntries)
      .where(eq(journalEntries.userId, userId)),
  ]);
  const thisYear = new Date().getUTCFullYear();
  const firsts = [cooks?.first, entries?.first]
    .filter((value): value is Date => value instanceof Date)
    .map((value) => value.getUTCFullYear());
  const start = Math.min(year, thisYear, ...firsts);
  const end = Math.max(year, thisYear);
  return Array.from({ length: end - start + 1 }, (_, i) => end - i);
}
