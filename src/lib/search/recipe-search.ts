import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { recipes, recipeTagRelations, recipeTags } from "@/db/schema.recipes";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import { averageRatingFor } from "@/lib/search/recipe-ratings";
import { visibleTo } from "@/lib/search/recipe-summaries";
import {
  parseSearchTerms,
  recipeMatchesTerms,
  titleMatchRank,
} from "@/lib/search/recipe-text-search";
import type { RecipeSearchResult } from "@/lib/types/recipe-types";
import type { RecipeSearchParams } from "@/lib/validations/recipe-schemas";

const logger = createOperationLogger("recipe-search");

// Matches recipeTotalMinutes: a recipe's own total, or prep and cook when they
// add up to more.
const TOTAL_MINUTES = sql`MAX(
  COALESCE(${recipes.totalTimeMinutes}, 0),
  COALESCE(${recipes.prepTimeMinutes}, 0) + COALESCE(${recipes.cookTimeMinutes}, 0)
)`;

export async function searchRecipes(
  userId: string,
  searchParams: RecipeSearchParams,
): Promise<RecipeSearchResult> {
  try {
    const {
      query,
      cuisine,
      difficulty,
      tags: searchTags,
      maxPrepTime,
      maxCookTime,
      maxTotalTime,
      authorId,
      recipeIds,
      servings,
      isPublic,
      sortBy,
      sortOrder,
      limit,
      offset,
    } = searchParams;

    const conditions = [visibleTo(userId)];

    if (isPublic !== undefined) {
      conditions.push(eq(recipes.isPublic, isPublic));
    }

    if (authorId) {
      conditions.push(eq(recipes.userId, authorId));
    }

    if (recipeIds) {
      conditions.push(inArray(recipes.id, recipeIds));
    }

    const searchTerms = parseSearchTerms(query ?? "");
    const matchesTerms = recipeMatchesTerms(searchTerms, userId);
    if (matchesTerms) {
      conditions.push(matchesTerms);
    }

    // Filter by cuisine
    if (cuisine && cuisine.length > 0) {
      conditions.push(inArray(recipes.cuisine, cuisine));
    }

    // Filter by difficulty
    if (difficulty && difficulty.length > 0) {
      conditions.push(inArray(recipes.difficulty, difficulty));
    }

    // Filter by prep time
    if (maxPrepTime) {
      conditions.push(
        sql`COALESCE(${recipes.prepTimeMinutes}, 0) <= ${maxPrepTime}`,
      );
    }

    // Filter by cook time
    if (maxCookTime) {
      conditions.push(
        sql`COALESCE(${recipes.cookTimeMinutes}, 0) <= ${maxCookTime}`,
      );
    }

    if (maxTotalTime) {
      conditions.push(sql`${TOTAL_MINUTES} BETWEEN 1 AND ${maxTotalTime}`);
    }

    // Filter by servings
    if (servings) {
      conditions.push(eq(recipes.servings, servings));
    }

    if (searchTags && searchTags.length > 0) {
      const taggedRecipes = db
        .select({ recipeId: recipeTagRelations.recipeId })
        .from(recipeTagRelations)
        .innerJoin(recipeTags, eq(recipeTagRelations.tagId, recipeTags.id))
        .where(inArray(recipeTags.name, searchTags))
        .groupBy(recipeTagRelations.recipeId)
        .having(sql`COUNT(DISTINCT ${recipeTags.id}) = ${searchTags.length}`);
      conditions.push(inArray(recipes.id, taggedRecipes));
    }

    const sortColumn =
      sortBy === "relevance"
        ? null
        : {
            title: recipes.title,
            createdAt: recipes.createdAt,
            updatedAt: recipes.updatedAt,
            prepTimeMinutes: recipes.prepTimeMinutes,
            cookTimeMinutes: recipes.cookTimeMinutes,
            difficulty: recipes.difficulty,
            totalTime: TOTAL_MINUTES,
            averageRating: averageRatingFor(userId),
          }[sortBy];
    const direction = sortOrder === "asc" ? asc : desc;
    const orderBy = sortColumn
      ? [direction(sortColumn)]
      : searchTerms.length > 0
        ? [titleMatchRank(searchTerms), desc(recipes.createdAt)]
        : [];

    const [[{ total }], rows] = await Promise.all([
      db
        .select({ total: count() })
        .from(recipes)
        .where(and(...conditions)),
      db
        .select({ id: recipes.id })
        .from(recipes)
        .where(and(...conditions))
        .orderBy(...orderBy)
        .limit(limit)
        .offset(offset),
    ]);

    logger.info(
      { userId, resultsCount: rows.length, total, query },
      "Recipe search completed",
    );
    return { ids: rows.map((row) => row.id), total };
  } catch (error) {
    logError(logger, "Recipe search failed", error, { userId, searchParams });
    throw error;
  }
}
