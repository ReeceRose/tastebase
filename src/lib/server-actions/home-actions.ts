"use server";

import { and, asc, eq, max, ne, notInArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { recipeCooks, recipes } from "@/db/schema.recipes";
import { loadDinnerPicks } from "@/lib/home/dinner-picks";
import { loadHouseActivity } from "@/lib/home/house-activity";
import { loadNextMenu } from "@/lib/home/next-menu";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import { cookVisibleTo } from "@/lib/search/journal-visibility";
import {
  findRecentlyViewedSummaries,
  findRecipeSummaries,
  findRecipeSummariesByIds,
  visibleTo,
} from "@/lib/search/recipe-summaries";
import { getAuthenticatedUser } from "@/lib/server-actions/base";
import type { RecipeSummary } from "@/lib/types";
import type {
  DinnerPicksResult,
  HomeMenu,
  HouseActivityResult,
} from "@/lib/types/home-types";
import type { RecipeSummariesResult } from "@/lib/types/recipe-types";
import { isNextRedirectError } from "@/lib/utils";
import { NOT_LATELY_DAYS } from "@/lib/utils/dinner-picks";
import { getRequestTimeZone } from "@/lib/utils/request-time-zone";
import { dayKeyIn } from "@/lib/utils/time-zone";

const logger = createOperationLogger("home-actions");

export async function getDinnerPicks(
  round: number,
): Promise<DinnerPicksResult> {
  try {
    const user = await getAuthenticatedUser();
    return await loadDinnerPicks(user.id, round);
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load dinner picks", error);
    return {
      picks: [],
      today: "",
      nextRound: null,
      recipeCount: 0,
      error: "Your recipes didn't load. Try again.",
    };
  }
}

export async function getNextMenu(): Promise<HomeMenu | null> {
  try {
    const user = await getAuthenticatedUser();
    const today = dayKeyIn(new Date(), await getRequestTimeZone());
    return await loadNextMenu(user.id, today);
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load the next menu", error);
    return null;
  }
}

// Leaves out the recipes already showing as this round's dinner picks
export async function getLatestFromHouse(
  limit: number,
  picksRound: number,
): Promise<RecipeSummariesResult> {
  try {
    const user = await getAuthenticatedUser();
    const { picks } = await loadDinnerPicks(user.id, picksRound);
    const notPicked = notInArray(
      recipes.id,
      picks.map((pick) => pick.recipe.id),
    );
    const fromOthers = await findRecipeSummaries({
      userId: user.id,
      where: and(ne(recipes.userId, user.id), notPicked),
      limit,
    });
    if (fromOthers.length > 0) return { recipes: fromOthers, error: null };
    return {
      recipes: await findRecipeSummaries({
        userId: user.id,
        where: notPicked,
        limit,
      }),
      error: null,
    };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load latest recipes", error);
    return {
      recipes: [],
      error: "The latest recipes didn't load. Try again.",
    };
  }
}

export async function getRecentlyOpened(
  limit: number,
): Promise<RecipeSummariesResult> {
  try {
    const user = await getAuthenticatedUser();
    return {
      recipes: await findRecentlyViewedSummaries(user.id, limit),
      error: null,
    };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load recently opened recipes", error);
    return {
      recipes: [],
      error: "Your recent recipes didn't load. Try again.",
    };
  }
}

export async function getHouseActivity(
  cookLimit: number,
  lineLimit: number,
): Promise<HouseActivityResult> {
  try {
    const user = await getAuthenticatedUser();
    const zone = await getRequestTimeZone();
    return await loadHouseActivity(user.id, zone, cookLimit, lineLimit);
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load house activity", error);
    return {
      today: "",
      cooks: [],
      lines: [],
      edits: [],
      livesAlone: false,
      error: "What the house has been up to didn't load. Try again.",
    };
  }
}

export async function getForgottenRecipes(
  limit: number,
): Promise<RecipeSummary[]> {
  try {
    const user = await getAuthenticatedUser();
    const cutoff = new Date(Date.now() - NOT_LATELY_DAYS * 86_400_000);
    const lastCookedAt = max(recipeCooks.cookedAt);
    const rows = await db
      .select({ id: recipes.id, lastCookedAt })
      .from(recipes)
      .innerJoin(recipeCooks, eq(recipeCooks.recipeId, recipes.id))
      .where(and(visibleTo(user.id), cookVisibleTo(user.id)))
      .groupBy(recipes.id)
      .having(sql`${lastCookedAt} <= ${Math.floor(cutoff.getTime() / 1000)}`)
      .orderBy(asc(lastCookedAt))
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
    logError(logger, "Failed to load forgotten recipes", error);
    return [];
  }
}
