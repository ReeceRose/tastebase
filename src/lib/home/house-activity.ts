import {
  and,
  count,
  countDistinct,
  desc,
  eq,
  gte,
  inArray,
  isNull,
  lte,
  max,
  ne,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { journalEntries, journalEntryRecipes } from "@/db/schema.journal";
import {
  recipeCooks,
  recipeModifications,
  recipeNotes,
  recipes,
} from "@/db/schema.recipes";
import { loadJournalEntries } from "@/lib/search/journal-entries";
import { cookVisibleTo, sharedByOthers } from "@/lib/search/journal-visibility";
import { visibleTo } from "@/lib/search/recipe-summaries";
import { ActivityKind, JournalEntryKind } from "@/lib/types";
import type {
  HouseActivityItem,
  HouseActivityResult,
  HouseCook,
  HouseEdits,
} from "@/lib/types/home-types";
import { timestampToDay } from "@/lib/utils/journal";
import { resolveSwatch } from "@/lib/utils/swatches";
import { dayKeyIn } from "@/lib/utils/time-zone";

const DAY_MS = 24 * 60 * 60 * 1000;
const EDIT_WINDOW_DAYS = 14;
const NOTE_LENGTH = 120;
const WORDS_LENGTH = 200;
// Repeat taps and dinners that also have an entry drop out of these
const EXTRA_COOKS = 10;
// Finishing just after midnight still counts as cooking the evening before
const LATE_NIGHT_MS = 4 * 60 * 60 * 1000;

const recipeColumns = {
  recipeId: recipes.id,
  slug: recipes.slug,
  title: recipes.title,
  swatch: recipes.swatch,
  actorId: users.id,
  actorName: users.name,
};

interface RecipeRow {
  recipeId: string;
  slug: string;
  title: string;
  swatch: string | null;
}

function activityRecipe(row: RecipeRow) {
  return {
    slug: row.slug,
    title: row.title,
    swatch: resolveSwatch(row.recipeId, row.swatch),
  };
}

function excerpt(text: string, length: number): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > length ? `${flat.slice(0, length - 1)}…` : flat;
}

async function loadEntryCooks(
  viewerId: string,
  limit: number,
): Promise<HouseCook[]> {
  const entries = await loadJournalEntries(
    viewerId,
    and(
      sharedByOthers(viewerId),
      eq(journalEntries.kind, JournalEntryKind.COOKED),
    ) as SQL,
    limit,
  );
  return entries.map((entry) => ({
    id: `entry-${entry.id}`,
    actor: { id: entry.userId, name: entry.authorName },
    recipes: entry.recipes.flatMap((recipe) =>
      recipe.recipeId && recipe.slug
        ? [
            activityRecipe({
              recipeId: recipe.recipeId,
              slug: recipe.slug,
              title: recipe.title,
              swatch: recipe.swatch,
            }),
          ]
        : [],
    ),
    day: timestampToDay(entry.happenedAt),
    at: entry.happenedAt,
    rating: entry.rating,
    words: entry.content ? excerpt(entry.content, WORDS_LENGTH) : null,
    photo: entry.photos[0]?.filename ?? null,
  }));
}

function dinnerKey(userId: string, recipeId: string, day: string): string {
  return `${userId}:${recipeId}:${day}`;
}

// Cooks from cook mode that have no journal entry for the same dinner
async function loadPlainCooks(
  viewerId: string,
  zone: string,
  limit: number,
): Promise<HouseCook[]> {
  const rows = await db
    .select({ id: recipeCooks.id, at: recipeCooks.cookedAt, ...recipeColumns })
    .from(recipeCooks)
    .innerJoin(recipes, eq(recipeCooks.recipeId, recipes.id))
    .innerJoin(users, eq(recipeCooks.userId, users.id))
    .where(
      and(
        visibleTo(viewerId),
        ne(recipeCooks.userId, viewerId),
        isNull(recipeCooks.journalEntryId),
        cookVisibleTo(viewerId),
      ),
    )
    .orderBy(desc(recipeCooks.cookedAt), desc(recipeCooks.id))
    .limit(limit * EXTRA_COOKS);
  if (rows.length === 0) return [];

  const times = rows.map((row) => row.at.getTime());
  const logged = await db
    .select({
      userId: journalEntries.userId,
      recipeId: journalEntryRecipes.recipeId,
      happenedAt: journalEntries.happenedAt,
    })
    .from(journalEntryRecipes)
    .innerJoin(
      journalEntries,
      eq(journalEntryRecipes.entryId, journalEntries.id),
    )
    .where(
      and(
        eq(journalEntries.kind, JournalEntryKind.COOKED),
        inArray(journalEntries.userId, [
          ...new Set(rows.map((row) => row.actorId)),
        ]),
        inArray(journalEntryRecipes.recipeId, [
          ...new Set(rows.map((row) => row.recipeId)),
        ]),
        gte(
          journalEntries.happenedAt,
          new Date(Math.min(...times) - 2 * DAY_MS),
        ),
        lte(
          journalEntries.happenedAt,
          new Date(Math.max(...times) + 2 * DAY_MS),
        ),
      ),
    );
  const seen = new Set(
    logged.flatMap((entry) =>
      entry.recipeId
        ? [
            dinnerKey(
              entry.userId,
              entry.recipeId,
              timestampToDay(entry.happenedAt),
            ),
          ]
        : [],
    ),
  );

  const cooks: HouseCook[] = [];
  for (const row of rows) {
    const day = dayKeyIn(row.at, zone);
    const evening = dayKeyIn(new Date(row.at.getTime() - LATE_NIGHT_MS), zone);
    const keys = [day, evening].map((value) =>
      dinnerKey(row.actorId, row.recipeId, value),
    );
    if (keys.some((key) => seen.has(key))) continue;
    for (const key of keys) seen.add(key);
    cooks.push({
      id: `cook-${row.id}`,
      actor: { id: row.actorId, name: row.actorName },
      recipes: [activityRecipe(row)],
      day,
      at: row.at,
      rating: null,
      words: null,
      photo: null,
    });
  }
  return cooks.slice(0, limit);
}

async function loadLines(
  viewerId: string,
  zone: string,
  limit: number,
): Promise<HouseActivityItem[]> {
  const [added, notes] = await Promise.all([
    db
      .select({ at: recipes.createdAt, ...recipeColumns })
      .from(recipes)
      .innerJoin(users, eq(recipes.userId, users.id))
      .where(and(visibleTo(viewerId), ne(recipes.userId, viewerId)))
      .orderBy(desc(recipes.createdAt))
      .limit(limit),
    db
      .select({
        id: recipeNotes.id,
        content: recipeNotes.content,
        at: recipeNotes.createdAt,
        ...recipeColumns,
      })
      .from(recipeNotes)
      .innerJoin(recipes, eq(recipeNotes.recipeId, recipes.id))
      .innerJoin(users, eq(recipeNotes.userId, users.id))
      .where(
        and(
          visibleTo(viewerId),
          eq(recipeNotes.isPrivate, false),
          ne(recipeNotes.userId, viewerId),
        ),
      )
      .orderBy(desc(recipeNotes.createdAt))
      .limit(limit),
  ]);

  return [
    ...added.map((row) => ({
      id: `added-${row.recipeId}`,
      kind: ActivityKind.ADDED,
      actor: { id: row.actorId, name: row.actorName },
      recipe: activityRecipe(row),
      day: dayKeyIn(row.at, zone),
      at: row.at,
      excerpt: null,
    })),
    ...notes.map((row) => ({
      id: `note-${row.id}`,
      kind: ActivityKind.NOTE,
      actor: { id: row.actorId, name: row.actorName },
      recipe: activityRecipe(row),
      day: dayKeyIn(row.at, zone),
      at: row.at,
      excerpt: excerpt(row.content, NOTE_LENGTH),
    })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, limit);
}

async function loadEdits(viewerId: string): Promise<HouseEdits[]> {
  const rows = await db
    .select({
      actorId: users.id,
      actorName: users.name,
      recipeCount: countDistinct(recipes.id),
    })
    .from(recipeModifications)
    .innerJoin(recipes, eq(recipeModifications.recipeId, recipes.id))
    .innerJoin(users, eq(recipeModifications.userId, users.id))
    .where(
      and(
        visibleTo(viewerId),
        ne(recipeModifications.userId, viewerId),
        gte(
          recipeModifications.createdAt,
          new Date(Date.now() - EDIT_WINDOW_DAYS * DAY_MS),
        ),
      ),
    )
    .groupBy(users.id)
    .orderBy(desc(max(recipeModifications.createdAt)));
  return rows.map((row) => ({
    actor: { id: row.actorId, name: row.actorName },
    recipeCount: row.recipeCount,
  }));
}

async function isOnlyMember(): Promise<boolean> {
  const [members] = await db.select({ value: count() }).from(users);
  return (members?.value ?? 1) <= 1;
}

export async function loadHouseActivity(
  viewerId: string,
  zone: string,
  cookLimit: number,
  lineLimit: number,
): Promise<HouseActivityResult> {
  const [entryCooks, plainCooks, lines, edits, livesAlone] = await Promise.all([
    loadEntryCooks(viewerId, cookLimit),
    loadPlainCooks(viewerId, zone, cookLimit),
    loadLines(viewerId, zone, lineLimit),
    loadEdits(viewerId),
    isOnlyMember(),
  ]);
  return {
    today: dayKeyIn(new Date(), zone),
    cooks: [...entryCooks, ...plainCooks]
      .sort(
        (a, b) => b.day.localeCompare(a.day) || b.at.getTime() - a.at.getTime(),
      )
      .slice(0, cookLimit),
    lines,
    edits,
    livesAlone,
    error: null,
  };
}
