"use server";

import { and, count, countDistinct, desc, eq, gte } from "drizzle-orm";
import { nanoid } from "nanoid";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { recipeCooks, recipes } from "@/db/schema.recipes";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import { cookVisibleTo } from "@/lib/search/journal-visibility";
import { visibleTo } from "@/lib/search/recipe-summaries";
import { getAuthenticatedUser } from "@/lib/server-actions/base";
import type { RecipeCookSummary } from "@/lib/types/recipe-types";
import { isNextRedirectError } from "@/lib/utils";
import { COOK_REPEAT_WINDOW_MS } from "@/lib/utils/recipe-constants";
import { getRequestTimeZone } from "@/lib/utils/request-time-zone";
import { dayKeyIn } from "@/lib/utils/time-zone";

const logger = createOperationLogger("recipe-cook-actions");

interface CookResult {
  success: boolean;
  recorded: boolean;
  // The person's own cooks of the recipe, and the day this one falls on
  timesCooked: number;
  cookedOn: string | null;
  error: string | null;
}

function notRecorded(error: string): CookResult {
  return {
    success: false,
    recorded: false,
    timesCooked: 0,
    cookedOn: null,
    error,
  };
}

async function recorded(
  recipeId: string,
  userId: string,
  cookedAt: Date,
  isNew: boolean,
): Promise<CookResult> {
  const [total] = await db
    .select({ value: count() })
    .from(recipeCooks)
    .where(
      and(eq(recipeCooks.recipeId, recipeId), eq(recipeCooks.userId, userId)),
    );
  return {
    success: true,
    recorded: isNew,
    timesCooked: Math.max(total?.value ?? 0, 1),
    cookedOn: dayKeyIn(cookedAt, await getRequestTimeZone()),
    error: null,
  };
}

export async function recordRecipeCook(recipeId: string): Promise<CookResult> {
  try {
    const user = await getAuthenticatedUser();

    const [recipe] = await db
      .select({ id: recipes.id, slug: recipes.slug })
      .from(recipes)
      .where(and(eq(recipes.id, recipeId), visibleTo(user.id)))
      .limit(1);
    if (!recipe) {
      return notRecorded("Recipe not found");
    }

    const since = new Date(Date.now() - COOK_REPEAT_WINDOW_MS);
    const [recent] = await db
      .select({
        id: recipeCooks.id,
        cookedAt: recipeCooks.cookedAt,
        journalEntryId: recipeCooks.journalEntryId,
      })
      .from(recipeCooks)
      .where(
        and(
          eq(recipeCooks.recipeId, recipeId),
          eq(recipeCooks.userId, user.id),
          gte(recipeCooks.cookedAt, since),
        ),
      )
      .orderBy(desc(recipeCooks.cookedAt))
      .limit(1);
    if (recent) {
      // Already logged by hand: finishing confirms it was made, so deleting
      // that journal entry no longer takes the cook away.
      if (recent.journalEntryId) {
        await db
          .update(recipeCooks)
          .set({ journalEntryId: null })
          .where(eq(recipeCooks.id, recent.id));
      }
      return recorded(recipeId, user.id, recent.cookedAt, false);
    }

    const cookedAt = new Date();
    await db.insert(recipeCooks).values({
      id: nanoid(),
      recipeId,
      userId: user.id,
      cookedAt,
    });

    revalidatePath(`/recipes/${recipe.slug}`);
    revalidatePath("/");
    logger.info({ recipeId, userId: user.id }, "Recorded recipe cook");
    return recorded(recipeId, user.id, cookedAt, true);
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to record recipe cook", error, { recipeId });
    return notRecorded("Couldn't mark this recipe as cooked");
  }
}

export async function getRecipeCookSummary(
  recipeId: string,
): Promise<RecipeCookSummary> {
  try {
    const user = await getAuthenticatedUser();
    // Someone else's private entry mustn't show up here as a cook
    const known = and(
      eq(recipeCooks.recipeId, recipeId),
      visibleTo(user.id),
      cookVisibleTo(user.id),
    );
    const [[total], [last]] = await Promise.all([
      db
        .select({
          value: count(),
          people: countDistinct(recipeCooks.userId),
        })
        .from(recipeCooks)
        .innerJoin(recipes, eq(recipeCooks.recipeId, recipes.id))
        .where(known),
      db
        .select({
          cookedAt: recipeCooks.cookedAt,
          userId: users.id,
          userName: users.name,
        })
        .from(recipeCooks)
        .innerJoin(users, eq(recipeCooks.userId, users.id))
        .innerJoin(recipes, eq(recipeCooks.recipeId, recipes.id))
        .where(known)
        .orderBy(desc(recipeCooks.cookedAt))
        .limit(1),
    ]);

    return {
      count: total?.value ?? 0,
      people: total?.people ?? 0,
      lastCookedAt: last?.cookedAt ?? null,
      lastCookedBy: last ? { id: last.userId, name: last.userName } : null,
    };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load cook summary", error, { recipeId });
    return { count: 0, people: 0, lastCookedAt: null, lastCookedBy: null };
  }
}
