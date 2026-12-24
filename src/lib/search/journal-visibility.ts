import { and, eq, isNull, notExists, or, type SQL, sql } from "drizzle-orm";
import { db } from "@/db";
import { journalEntries, journalEntryRecipes } from "@/db/schema.journal";
import { recipeCooks, recipes } from "@/db/schema.recipes";
import { visibleTo } from "@/lib/search/recipe-summaries";
import { JournalEntryKind } from "@/lib/types";

// Covers the entry's whole day in any time zone, and a late finish
const SAME_DINNER_SECONDS = 36 * 60 * 60;

// Shared entries by other people whose every recipe this person can see. A
// deleted recipe may have been private, and the entry still has its name.
export function sharedByOthers(viewerId: string): SQL {
  return and(
    sql`${journalEntries.userId} <> ${viewerId}`,
    eq(journalEntries.isPrivate, false),
    notExists(
      db
        .select({ id: journalEntryRecipes.id })
        .from(journalEntryRecipes)
        .leftJoin(
          recipes,
          and(
            eq(journalEntryRecipes.recipeId, recipes.id),
            visibleTo(viewerId),
          ),
        )
        .where(
          and(
            eq(journalEntryRecipes.entryId, journalEntries.id),
            isNull(recipes.id),
          ),
        ),
    ),
  ) as SQL;
}

// Everything the house can see: the viewer's own shared entries and others'
export function sharedWithHouse(viewerId: string): SQL {
  return or(
    and(
      eq(journalEntries.userId, viewerId),
      eq(journalEntries.isPrivate, false),
    ),
    sharedByOthers(viewerId),
  ) as SQL;
}

// Cooks this person may know about. Someone else's is left out when a private
// entry covers the same dinner, linked or not: older entries never were.
export function cookVisibleTo(viewerId: string): SQL {
  return or(
    eq(recipeCooks.userId, viewerId),
    notExists(
      db
        .select({ id: journalEntries.id })
        .from(journalEntries)
        .innerJoin(
          journalEntryRecipes,
          eq(journalEntryRecipes.entryId, journalEntries.id),
        )
        .where(
          and(
            eq(journalEntryRecipes.recipeId, recipeCooks.recipeId),
            eq(journalEntries.userId, recipeCooks.userId),
            eq(journalEntries.isPrivate, true),
            eq(journalEntries.kind, JournalEntryKind.COOKED),
            sql`abs(${journalEntries.happenedAt} - ${recipeCooks.cookedAt}) <= ${SAME_DINNER_SECONDS}`,
          ),
        ),
    ),
  ) as SQL;
}
