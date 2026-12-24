import { and, count, eq, gte, lt, max, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { recipeCooks, recipeFavorites, recipes } from "@/db/schema.recipes";
import { cookVisibleTo } from "@/lib/search/journal-visibility";
import {
  findRecipeSummariesByIds,
  visibleTo,
} from "@/lib/search/recipe-summaries";
import type { DinnerPicksResult } from "@/lib/types/home-types";
import { chooseDinnerPicks, picksRoundCount } from "@/lib/utils/dinner-picks";
import { getRequestTimeZone } from "@/lib/utils/request-time-zone";
import { recipeTotalMinutes } from "@/lib/utils/time-formatting";
import { dayKeyIn, noonIn } from "@/lib/utils/time-zone";

const HALF_DAY_MS = 12 * 60 * 60 * 1000;

// Cached for the request, so the tiles below can leave out what's picked
export const loadDinnerPicks = cache(
  async (userId: string, round: number): Promise<DinnerPicksResult> => {
    const zone = await getRequestTimeZone();
    const today = dayKeyIn(new Date(), zone);
    const dayStart = new Date(noonIn(today, zone).getTime() - HALF_DAY_MS);

    const [rows, cooks, cookedToday, favourites] = await Promise.all([
      db
        .select({
          id: recipes.id,
          userId: recipes.userId,
          createdAt: recipes.createdAt,
          prepTimeMinutes: recipes.prepTimeMinutes,
          cookTimeMinutes: recipes.cookTimeMinutes,
          totalTimeMinutes: recipes.totalTimeMinutes,
        })
        .from(recipes)
        .where(visibleTo(userId)),
      db
        .select({
          recipeId: recipeCooks.recipeId,
          last: max(recipeCooks.cookedAt),
          byViewer: count(
            sql`case when ${recipeCooks.userId} = ${userId} then 1 end`,
          ),
        })
        .from(recipeCooks)
        .where(and(lt(recipeCooks.cookedAt, dayStart), cookVisibleTo(userId)))
        .groupBy(recipeCooks.recipeId),
      db
        .selectDistinct({ recipeId: recipeCooks.recipeId })
        .from(recipeCooks)
        .where(and(gte(recipeCooks.cookedAt, dayStart), cookVisibleTo(userId))),
      db
        .select({ recipeId: recipeFavorites.recipeId })
        .from(recipeFavorites)
        .where(eq(recipeFavorites.userId, userId)),
    ]);

    const cookByRecipe = new Map(cooks.map((row) => [row.recipeId, row]));
    const favouriteIds = new Set(favourites.map((row) => row.recipeId));
    const madeToday = new Set(cookedToday.map((row) => row.recipeId));
    const candidates = rows.map((row) => {
      const cooked = cookByRecipe.get(row.id);
      return {
        id: row.id,
        isOwn: row.userId === userId,
        isFavourite: favouriteIds.has(row.id),
        totalMinutes: recipeTotalMinutes(row),
        addedDay: dayKeyIn(row.createdAt, zone),
        timesMadeByViewer: cooked?.byViewer ?? 0,
        lastMadeDay: cooked?.last ? dayKeyIn(cooked.last, zone) : null,
      };
    });

    const choices = chooseDinnerPicks(
      candidates,
      today,
      `${userId}:${today}`,
      round,
    );
    const summaries = await findRecipeSummariesByIds(
      userId,
      choices.map((choice) => choice.id),
    );
    const summaryById = new Map(summaries.map((recipe) => [recipe.id, recipe]));
    const candidateById = new Map(candidates.map((item) => [item.id, item]));
    const rounds = picksRoundCount(candidates.length);

    return {
      picks: choices.flatMap(({ id, reason }) => {
        const recipe = summaryById.get(id);
        const candidate = candidateById.get(id);
        if (!recipe || !candidate) return [];
        return [
          {
            recipe,
            reason,
            addedDay: candidate.addedDay,
            lastMadeDay: candidate.lastMadeDay,
            madeToday: madeToday.has(id),
          },
        ];
      }),
      today,
      nextRound: rounds > 1 ? ((round % rounds) + 1) % rounds : null,
      recipeCount: candidates.length,
      error: null,
    };
  },
);
