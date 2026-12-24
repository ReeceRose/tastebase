"use server";

import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  lt,
  lte,
  max,
  min,
  type SQL,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import { journalEntries, journalPhotos } from "@/db/schema.journal";
import { recipeCooks } from "@/db/schema.recipes";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import {
  countJournalTotals,
  entriesWithRecipe,
  journalYears,
  loadEntryRecipes,
  loadJournalEntries,
  loadUserCooks,
  NEWEST_ENTRY_FIRST,
} from "@/lib/search/journal-entries";
import { findRecipeSummariesByIds } from "@/lib/search/recipe-summaries";
import { getAuthenticatedUser } from "@/lib/server-actions/base";
import { JournalEntryKind, type RecipeSummary } from "@/lib/types";
import type {
  OnThisDay,
  RecipeHistory,
  WallPhotosResult,
  YearReview,
  YearSnapshot,
} from "@/lib/types/journal-lookback-types";
import type {
  JournalEntry,
  JournalEntryRecipe,
  JournalGroup,
} from "@/lib/types/journal-types";
import { isNextRedirectError } from "@/lib/utils";
import {
  cookedHeading,
  dayToTimestamp,
  joinTitles,
  journalPageLimit,
  timestampToDay,
} from "@/lib/utils/journal";
import {
  buildHeatmap,
  busiestMonth,
  countByMonth,
  countCooksByDay,
  HIGHLIGHT_COUNT,
  HIGHLIGHT_MIN_RATING,
  longestStreak,
  OLD_FAVOURITE_GAP_DAYS,
  OLD_FAVOURITE_MIN_COOKS,
  rankCounts,
  sameDayLastMonth,
  TOP_RECIPE_COUNT,
  WALL_PHOTO_PAGE_SIZE,
  yearsAgoLabel,
} from "@/lib/utils/journal-lookback";
import { getRequestTimeZone } from "@/lib/utils/request-time-zone";
import { dayKeyIn } from "@/lib/utils/time-zone";

const logger = createOperationLogger("journal-lookback-actions");
const DAY_MS = 24 * 60 * 60 * 1000;
const ON_THIS_DAY_LIMIT = 20;

// Cooks are stored as moments; a year in any time zone fits inside this range
function yearRange(year: number): [Date, Date] {
  return [
    new Date(Date.UTC(year - 1, 11, 31)),
    new Date(Date.UTC(year + 1, 0, 1, 23, 59, 59)),
  ];
}

function entryYearRange(year: number): SQL {
  return and(
    gte(journalEntries.happenedAt, dayToTimestamp(`${year}-01-01`)),
    lte(journalEntries.happenedAt, dayToTimestamp(`${year}-12-31`)),
  ) as SQL;
}

export async function getOnThisDay(): Promise<OnThisDay> {
  try {
    const user = await getAuthenticatedUser();
    const today = dayKeyIn(new Date(), await getRequestTimeZone());
    const older = await loadJournalEntries(
      user.id,
      and(
        eq(journalEntries.userId, user.id),
        sql`strftime('%m-%d', ${journalEntries.happenedAt}, 'unixepoch') = ${today.slice(5)}`,
        lt(
          journalEntries.happenedAt,
          dayToTimestamp(`${today.slice(0, 4)}-01-01`),
        ),
      ) as SQL,
      ON_THIS_DAY_LIMIT,
    );

    if (older.length > 0) {
      const groups: JournalGroup[] = [];
      for (const entry of older) {
        const day = timestampToDay(entry.happenedAt);
        const group = groups.find((item) => item.key === day);
        if (group) group.entries.push(entry);
        else
          groups.push({
            key: day,
            label: yearsAgoLabel(day, today),
            entries: [entry],
          });
      }
      return { groups };
    }

    const monthAgo = sameDayLastMonth(today);
    if (!monthAgo) return { groups: [] };
    const recent = await loadJournalEntries(
      user.id,
      and(
        eq(journalEntries.userId, user.id),
        eq(journalEntries.happenedAt, dayToTimestamp(monthAgo)),
      ) as SQL,
      ON_THIS_DAY_LIMIT,
    );
    return {
      groups:
        recent.length > 0
          ? [{ key: monthAgo, label: "A month ago", entries: recent }]
          : [],
    };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load on this day", error);
    return { groups: [] };
  }
}

// The best-rated cooks, the ones with more photos first
async function loadHighlights(
  userId: string,
  where: SQL,
): Promise<JournalEntry[]> {
  const best = await db
    .select({ id: journalEntries.id })
    .from(journalEntries)
    .leftJoin(journalPhotos, eq(journalPhotos.entryId, journalEntries.id))
    .where(
      and(
        where,
        eq(journalEntries.kind, JournalEntryKind.COOKED),
        gte(journalEntries.rating, HIGHLIGHT_MIN_RATING),
      ),
    )
    .groupBy(journalEntries.id)
    .orderBy(
      desc(journalEntries.rating),
      desc(count(journalPhotos.id)),
      ...NEWEST_ENTRY_FIRST,
    )
    .limit(HIGHLIGHT_COUNT);
  if (best.length === 0) return [];

  const ids = best.map((row) => row.id);
  const entries = await loadJournalEntries(
    userId,
    inArray(journalEntries.id, ids),
    ids.length,
  );
  return entries.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

export async function getYearReview(year: number): Promise<YearReview | null> {
  try {
    const user = await getAuthenticatedUser();
    const zone = await getRequestTimeZone();
    const [from, to] = yearRange(year);
    const ownEntries = and(
      eq(journalEntries.userId, user.id),
      entryYearRange(year),
    ) as SQL;
    const [cooks, firstCooks, entryTotals, highlights, years] =
      await Promise.all([
        loadUserCooks(user.id, from, to),
        db
          .select({
            recipeId: recipeCooks.recipeId,
            first: min(recipeCooks.cookedAt),
          })
          .from(recipeCooks)
          .where(eq(recipeCooks.userId, user.id))
          .groupBy(recipeCooks.recipeId),
        countJournalTotals(ownEntries),
        loadHighlights(user.id, ownEntries),
        journalYears(user.id, year),
      ]);

    const inYear = cooks.filter((cook) =>
      dayKeyIn(cook.cookedAt, zone).startsWith(`${year}-`),
    );
    const dayCounts = countCooksByDay(inYear, zone, year);
    const months = countByMonth(dayCounts, year);
    const ranked = rankCounts(inYear.map((cook) => cook.recipeId));
    const summaries = await findRecipeSummariesByIds(
      user.id,
      ranked.slice(0, TOP_RECIPE_COUNT).map(([id]) => id),
    );
    const countById = new Map(ranked);

    return {
      year,
      totals: {
        cooks: inYear.length,
        recipes: ranked.length,
        newRecipes: firstCooks.filter(
          (row) =>
            row.first && dayKeyIn(row.first, zone).startsWith(`${year}-`),
        ).length,
        cookingDays: dayCounts.size,
        longestStreak: longestStreak([...dayCounts.keys()]),
        ...entryTotals,
      },
      weeks: buildHeatmap(year, dayCounts),
      busiestDay: Math.max(0, ...dayCounts.values()),
      months,
      busiestMonth: busiestMonth(months),
      topRecipes: summaries.map((recipe) => ({
        recipe,
        count: countById.get(recipe.id) ?? 0,
      })),
      highlights,
      years,
    };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load year in review", error, { year });
    return null;
  }
}

export async function getYearSnapshot(): Promise<YearSnapshot | null> {
  try {
    const user = await getAuthenticatedUser();
    const zone = await getRequestTimeZone();
    const today = dayKeyIn(new Date(), zone);
    const year = parseInt(today.slice(0, 4), 10);
    const [from, to] = yearRange(year);
    const cooks = (await loadUserCooks(user.id, from, to)).filter((cook) =>
      dayKeyIn(cook.cookedAt, zone).startsWith(`${year}-`),
    );
    return {
      year,
      month: parseInt(today.slice(5, 7), 10),
      cooks: cooks.length,
      recipes: new Set(cooks.map((cook) => cook.recipeId)).size,
    };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load year snapshot", error);
    return null;
  }
}

function wallCaption(
  kind: string,
  title: string | null,
  links: JournalEntryRecipe[],
): string {
  const titles = joinTitles(links.map((link) => link.title));
  if (kind === JournalEntryKind.COOKED) return cookedHeading(titles);
  return title ?? titles ?? "Note";
}

export async function getJournalPhotos(
  page: number,
): Promise<WallPhotosResult> {
  try {
    const limit = journalPageLimit(page, WALL_PHOTO_PAGE_SIZE);
    const user = await getAuthenticatedUser();
    const found = await db
      .select({
        id: journalPhotos.id,
        filename: journalPhotos.filename,
        entryId: journalEntries.id,
        kind: journalEntries.kind,
        title: journalEntries.title,
        happenedAt: journalEntries.happenedAt,
      })
      .from(journalPhotos)
      .innerJoin(journalEntries, eq(journalPhotos.entryId, journalEntries.id))
      .where(eq(journalEntries.userId, user.id))
      .orderBy(
        ...NEWEST_ENTRY_FIRST,
        asc(journalPhotos.sortOrder),
        asc(journalPhotos.id),
      )
      .limit(limit + 1);
    const rows = found.slice(0, limit);

    const linksByEntry = await loadEntryRecipes(user.id, [
      ...new Set(rows.map((row) => row.entryId)),
    ]);
    const photos = rows.map((row) => {
      const links = linksByEntry.get(row.entryId) ?? [];
      return {
        id: row.id,
        filename: row.filename,
        caption: wallCaption(row.kind, row.title, links),
        happenedAt: row.happenedAt,
        recipeSlug: links.find((link) => link.slug)?.slug ?? null,
      };
    });
    return { photos, hasMore: found.length > limit, error: null };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load journal photos", error);
    return {
      photos: [],
      hasMore: false,
      error: "Your photos didn't load. Try again.",
    };
  }
}

export async function getRecipeHistory(
  recipeId: string,
): Promise<RecipeHistory> {
  const empty = { count: 0, firstAt: null, lastAt: null, ratings: [] };
  try {
    const user = await getAuthenticatedUser();
    const [[cooks], rated] = await Promise.all([
      db
        .select({
          value: count(),
          firstAt: min(recipeCooks.cookedAt),
          lastAt: max(recipeCooks.cookedAt),
        })
        .from(recipeCooks)
        .where(
          and(
            eq(recipeCooks.recipeId, recipeId),
            eq(recipeCooks.userId, user.id),
          ),
        ),
      db
        .select({
          id: journalEntries.id,
          happenedAt: journalEntries.happenedAt,
          rating: journalEntries.rating,
        })
        .from(journalEntries)
        .where(
          and(
            entriesWithRecipe(recipeId),
            eq(journalEntries.userId, user.id),
            eq(journalEntries.kind, JournalEntryKind.COOKED),
            isNotNull(journalEntries.rating),
          ),
        )
        .orderBy(asc(journalEntries.happenedAt)),
    ]);
    return {
      count: cooks?.value ?? 0,
      firstAt: cooks?.firstAt ?? null,
      lastAt: cooks?.lastAt ?? null,
      ratings: rated.flatMap((row) =>
        row.rating
          ? [
              {
                entryId: row.id,
                day: timestampToDay(row.happenedAt),
                rating: row.rating,
              },
            ]
          : [],
      ),
    };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load recipe history", error, { recipeId });
    return empty;
  }
}

export async function getOldFavourites(
  limit: number,
): Promise<RecipeSummary[]> {
  try {
    const user = await getAuthenticatedUser();
    const lastCookedAt = max(recipeCooks.cookedAt);
    const times = count();
    const rows = await db
      .select({ id: recipeCooks.recipeId, lastCookedAt, times })
      .from(recipeCooks)
      .where(eq(recipeCooks.userId, user.id))
      .groupBy(recipeCooks.recipeId)
      .having(
        and(
          gte(times, OLD_FAVOURITE_MIN_COOKS),
          sql`${lastCookedAt} < ${Math.floor((Date.now() - OLD_FAVOURITE_GAP_DAYS * DAY_MS) / 1000)}`,
        ),
      )
      .orderBy(desc(times), asc(lastCookedAt))
      .limit(limit);

    const summaries = await findRecipeSummariesByIds(
      user.id,
      rows.map((row) => row.id),
    );
    const cookedAt = new Map(rows.map((row) => [row.id, row.lastCookedAt]));
    return summaries.map((summary) => ({
      ...summary,
      lastViewedAt: cookedAt.get(summary.id) ?? null,
    }));
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load old favourites", error);
    return [];
  }
}
