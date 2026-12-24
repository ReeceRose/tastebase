"use server";

import {
  and,
  eq,
  gte,
  inArray,
  isNull,
  lte,
  ne,
  or,
  type SQL,
} from "drizzle-orm";
import { nanoid } from "nanoid";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  journalEntries,
  journalEntryRecipes,
  journalPhotos,
} from "@/db/schema.journal";
import { recipeCooks, recipes } from "@/db/schema.recipes";
import {
  deleteUnreferencedImages,
  imagesInUse,
  storedImageExists,
} from "@/lib/file-storage/media-files";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import {
  entriesWithRecipe,
  loadJournalEntries,
} from "@/lib/search/journal-entries";
import { sharedWithHouse } from "@/lib/search/journal-visibility";
import { visibleTo } from "@/lib/search/recipe-summaries";
import { getAuthenticatedUser } from "@/lib/server-actions/base";
import { JournalEntryKind, JournalFilter } from "@/lib/types";
import type {
  JournalActionResult,
  JournalEntry,
  JournalEntryInput,
  JournalRecipeInput,
} from "@/lib/types/journal-types";
import { isNextRedirectError } from "@/lib/utils";
import {
  dayToTimestamp,
  JOURNAL_PAGE_SIZE,
  journalFilterKind,
  journalPageLimit,
  RECIPE_JOURNAL_LIMIT,
} from "@/lib/utils/journal";
import { getRequestTimeZone } from "@/lib/utils/request-time-zone";
import { dayKeyIn, noonIn } from "@/lib/utils/time-zone";
import { journalEntrySchema } from "@/lib/validations/journal-schemas";

const logger = createOperationLogger("journal-actions");

// Wide enough to cover the whole local day in any time zone.
const SAME_COOK_SEARCH_MS = 36 * 60 * 60 * 1000;
// Finishing just after midnight still counts as cooking the evening before.
const LATE_NIGHT_MS = 4 * 60 * 60 * 1000;
const NEW_ENTRY_ID = /^[\w-]{21}$/;

interface JournalResult {
  success: boolean;
  entries: JournalEntry[];
  hasMore: boolean;
  error: string | null;
}

export async function getJournal(
  filter: JournalFilter,
  page = 1,
): Promise<JournalResult> {
  try {
    const limit = journalPageLimit(page, JOURNAL_PAGE_SIZE);
    const user = await getAuthenticatedUser();
    const kind = journalFilterKind(filter);
    const where =
      filter === JournalFilter.EVERYONE
        ? sharedWithHouse(user.id)
        : (and(
            eq(journalEntries.userId, user.id),
            ...(kind ? [eq(journalEntries.kind, kind)] : []),
          ) as SQL);
    const entries = await loadJournalEntries(user.id, where, limit + 1);
    return {
      success: true,
      entries: entries.slice(0, limit),
      hasMore: entries.length > limit,
      error: null,
    };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load journal", error, { filter });
    return {
      success: false,
      entries: [],
      hasMore: false,
      error: "Your journal didn't load. Try again.",
    };
  }
}

// Pages grow: page 2 returns everything on pages 1 and 2
export async function getRecipeJournal(
  recipeId: string,
  page = 1,
): Promise<JournalResult> {
  try {
    const limit = journalPageLimit(page, RECIPE_JOURNAL_LIMIT);
    const user = await getAuthenticatedUser();
    const where = and(
      entriesWithRecipe(recipeId),
      or(
        eq(journalEntries.userId, user.id),
        eq(journalEntries.isPrivate, false),
      ),
    ) as SQL;
    const entries = await loadJournalEntries(user.id, where, limit + 1);
    return {
      success: true,
      entries: entries.slice(0, limit),
      hasMore: entries.length > limit,
      error: null,
    };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load recipe journal", error, { recipeId });
    return {
      success: false,
      entries: [],
      hasMore: false,
      error: "The cook log didn't load. Try again.",
    };
  }
}

// Whether something other than this entry already counted a cook of the
// recipe that day, such as cook mode
async function cookedThatDay(
  recipeId: string,
  userId: string,
  day: string,
  zone: string,
  entryId: string,
): Promise<boolean> {
  const noon = dayToTimestamp(day).getTime();
  const cooks = await db
    .select({ cookedAt: recipeCooks.cookedAt })
    .from(recipeCooks)
    .where(
      and(
        eq(recipeCooks.recipeId, recipeId),
        eq(recipeCooks.userId, userId),
        or(
          isNull(recipeCooks.journalEntryId),
          ne(recipeCooks.journalEntryId, entryId),
        ),
        gte(recipeCooks.cookedAt, new Date(noon - SAME_COOK_SEARCH_MS)),
        lte(recipeCooks.cookedAt, new Date(noon + SAME_COOK_SEARCH_MS)),
      ),
    );
  return cooks.some(
    ({ cookedAt }) =>
      dayKeyIn(cookedAt, zone) === day ||
      dayKeyIn(new Date(cookedAt.getTime() - LATE_NIGHT_MS), zone) === day,
  );
}

function revalidateJournal(slugs: string[]) {
  revalidatePath("/journal");
  for (const slug of new Set(slugs)) revalidatePath(`/recipes/${slug}`);
}

interface ResolvedRecipe {
  recipeId: string | null;
  title: string;
}

interface RecipeResolution {
  recipes: ResolvedRecipe[];
  error: string | null;
}

// Links must be recipes the person can see, or ones the entry already had
async function resolveRecipes(
  userId: string,
  requested: JournalRecipeInput[],
  previous: ResolvedRecipe[],
): Promise<RecipeResolution> {
  const ids = requested.flatMap((recipe) =>
    recipe.recipeId ? [recipe.recipeId] : [],
  );
  if (new Set(ids).size !== ids.length) {
    return { recipes: [], error: "That recipe is in there twice" };
  }
  const visible =
    ids.length > 0
      ? await db
          .select({ id: recipes.id, title: recipes.title })
          .from(recipes)
          .where(and(inArray(recipes.id, ids), visibleTo(userId)))
      : [];
  const titles = new Map(visible.map((recipe) => [recipe.id, recipe.title]));

  const resolved: ResolvedRecipe[] = [];
  for (const recipe of requested) {
    const title = recipe.recipeId ? titles.get(recipe.recipeId) : null;
    const kept = previous.find((link) =>
      recipe.recipeId
        ? link.recipeId === recipe.recipeId
        : !link.recipeId && link.title === recipe.title,
    );
    if (title) resolved.push({ recipeId: recipe.recipeId, title });
    else if (kept) resolved.push(kept);
    else return { recipes: [], error: "That recipe isn't available" };
  }
  return { recipes: resolved, error: null };
}

async function recipeSlugs(recipeIds: string[]): Promise<string[]> {
  if (recipeIds.length === 0) return [];
  const rows = await db
    .select({ slug: recipes.slug })
    .from(recipes)
    .where(inArray(recipes.id, recipeIds));
  return rows.map((row) => row.slug);
}

// newEntryId is the id a new entry gets. Sending the same one again after a
// save whose answer never arrived updates that entry instead of adding another.
export async function saveJournalEntry(
  input: JournalEntryInput,
  newEntryId: string | null = null,
): Promise<JournalActionResult> {
  try {
    const user = await getAuthenticatedUser();
    const parsed = journalEntrySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Check the entry and retry",
      };
    }
    const entry = parsed.data;
    if (newEntryId !== null && !NEW_ENTRY_ID.test(newEntryId)) {
      return { success: false, error: "That entry didn't save. Try again." };
    }

    const lookupId = entry.id ?? newEntryId;
    const [existing] = lookupId
      ? await db
          .select({ id: journalEntries.id, kind: journalEntries.kind })
          .from(journalEntries)
          .where(
            and(
              eq(journalEntries.id, lookupId),
              eq(journalEntries.userId, user.id),
            ),
          )
          .limit(1)
      : [null];
    if (entry.id && !existing) {
      return { success: false, error: "That entry doesn't exist any more" };
    }

    const cooked = entry.kind === JournalEntryKind.COOKED;
    if (cooked && entry.recipes.length === 0) {
      return { success: false, error: "Pick the recipe you made" };
    }
    const previousLinks: ResolvedRecipe[] = existing
      ? await db
          .select({
            recipeId: journalEntryRecipes.recipeId,
            title: journalEntryRecipes.recipeTitle,
          })
          .from(journalEntryRecipes)
          .where(eq(journalEntryRecipes.entryId, existing.id))
      : [];
    const resolution = await resolveRecipes(
      user.id,
      entry.recipes,
      previousLinks,
    );
    if (resolution.error) return { success: false, error: resolution.error };
    const links = resolution.recipes;

    const previousPhotos = existing
      ? await db
          .select({ filename: journalPhotos.filename })
          .from(journalPhotos)
          .where(eq(journalPhotos.entryId, existing.id))
      : [];
    const previous = new Set(previousPhotos.map((photo) => photo.filename));
    const kept = new Set(entry.photos.map((photo) => photo.filename));
    const added = [...kept].filter((filename) => !previous.has(filename));
    const removed = [...previous].filter((filename) => !kept.has(filename));
    if (kept.size !== entry.photos.length) {
      return { success: false, error: "The same photo is in there twice" };
    }
    if ((await imagesInUse(added)).size > 0) {
      return { success: false, error: "One of those photos is already used" };
    }
    const stored = await Promise.all(added.map(storedImageExists));
    if (stored.includes(false)) {
      return {
        success: false,
        error: "One of those photos is no longer stored. Add it again.",
      };
    }

    const happenedAt = dayToTimestamp(entry.happenedOn);
    const now = new Date();
    const entryId = existing?.id ?? newEntryId ?? nanoid();
    const values = {
      kind: entry.kind,
      title: cooked ? null : entry.title,
      content: entry.content,
      rating: cooked ? entry.rating : null,
      isPrivate: entry.isPrivate,
      happenedAt,
      updatedAt: now,
    };

    // The entry's own cooks are worked out again on every save, so changing its
    // recipes, date or kind corrects the counts. A recipe it already had with
    // no cook of its own was counted elsewhere, so it isn't added again.
    const ownCooks = existing
      ? await db
          .select({
            recipeId: recipeCooks.recipeId,
            cookedAt: recipeCooks.cookedAt,
          })
          .from(recipeCooks)
          .where(eq(recipeCooks.journalEntryId, existing.id))
      : [];
    const ownCookRecipes = new Set(ownCooks.map((cook) => cook.recipeId));
    const alreadyLinked = new Set(
      existing?.kind === JournalEntryKind.COOKED
        ? previousLinks.map((link) => link.recipeId)
        : [],
    );
    const zone = await getRequestTimeZone();
    const localNoon = noonIn(entry.happenedOn, zone);
    const cookedAt = localNoon > now ? now : localNoon;
    const cookRecipeIds: string[] = [];
    if (cooked) {
      for (const { recipeId } of links) {
        if (!recipeId) continue;
        if (alreadyLinked.has(recipeId) && !ownCookRecipes.has(recipeId)) {
          continue;
        }
        if (
          !(await cookedThatDay(
            recipeId,
            user.id,
            entry.happenedOn,
            zone,
            entryId,
          ))
        ) {
          cookRecipeIds.push(recipeId);
        }
      }
    }

    db.transaction((tx) => {
      if (existing) {
        tx.update(journalEntries)
          .set(values)
          .where(eq(journalEntries.id, entryId))
          .run();
        tx.delete(journalPhotos)
          .where(eq(journalPhotos.entryId, entryId))
          .run();
        tx.delete(journalEntryRecipes)
          .where(eq(journalEntryRecipes.entryId, entryId))
          .run();
      } else {
        tx.insert(journalEntries)
          .values({ ...values, id: entryId, userId: user.id, createdAt: now })
          .run();
      }
      if (links.length > 0) {
        tx.insert(journalEntryRecipes)
          .values(
            links.map((link, index) => ({
              id: nanoid(),
              entryId,
              recipeId: link.recipeId,
              recipeTitle: link.title,
              sortOrder: index,
            })),
          )
          .run();
      }
      if (entry.photos.length > 0) {
        tx.insert(journalPhotos)
          .values(
            entry.photos.map((photo, index) => ({
              ...photo,
              id: nanoid(),
              entryId,
              sortOrder: index,
              uploadedAt: now,
            })),
          )
          .run();
      }
      tx.delete(recipeCooks)
        .where(eq(recipeCooks.journalEntryId, entryId))
        .run();
      if (cookRecipeIds.length > 0) {
        tx.insert(recipeCooks)
          .values(
            cookRecipeIds.map((recipeId) => ({
              id: nanoid(),
              recipeId,
              userId: user.id,
              cookedAt,
              journalEntryId: entryId,
            })),
          )
          .run();
      }
    });

    await deleteUnreferencedImages(removed);

    const touched = [...links, ...previousLinks].flatMap((link) =>
      link.recipeId ? [link.recipeId] : [],
    );
    revalidateJournal(await recipeSlugs([...new Set(touched)]));
    revalidatePath("/");

    logger.info(
      {
        entryId,
        userId: user.id,
        kind: entry.kind,
        recipeCount: links.length,
        photoCount: entry.photos.length,
        created: !existing,
      },
      "Saved journal entry",
    );
    return { success: true, error: null };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to save journal entry", error);
    return { success: false, error: "That entry didn't save. Try again." };
  }
}

export async function deleteJournalEntry(
  entryId: string,
): Promise<JournalActionResult> {
  try {
    const user = await getAuthenticatedUser();
    const [entry] = await db
      .select({ id: journalEntries.id })
      .from(journalEntries)
      .where(
        and(eq(journalEntries.id, entryId), eq(journalEntries.userId, user.id)),
      )
      .limit(1);
    if (!entry) {
      return { success: false, error: "That entry doesn't exist any more" };
    }

    const [photos, links] = await Promise.all([
      db
        .select({ filename: journalPhotos.filename })
        .from(journalPhotos)
        .where(eq(journalPhotos.entryId, entryId)),
      db
        .select({ recipeId: journalEntryRecipes.recipeId })
        .from(journalEntryRecipes)
        .where(eq(journalEntryRecipes.entryId, entryId)),
    ]);

    db.transaction((tx) => {
      tx.delete(journalPhotos).where(eq(journalPhotos.entryId, entryId)).run();
      tx.delete(journalEntryRecipes)
        .where(eq(journalEntryRecipes.entryId, entryId))
        .run();
      tx.delete(recipeCooks)
        .where(eq(recipeCooks.journalEntryId, entryId))
        .run();
      tx.delete(journalEntries).where(eq(journalEntries.id, entryId)).run();
    });
    await deleteUnreferencedImages(photos.map((photo) => photo.filename));
    revalidatePath("/");

    revalidateJournal(
      await recipeSlugs(
        links.flatMap((link) => (link.recipeId ? [link.recipeId] : [])),
      ),
    );
    logger.info({ entryId, userId: user.id }, "Deleted journal entry");
    return { success: true, error: null };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to delete journal entry", error, { entryId });
    return { success: false, error: "That entry didn't delete. Try again." };
  }
}
