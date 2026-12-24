"use server";

import { and, count, eq, or } from "drizzle-orm";
import { nanoid } from "nanoid";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { journalEntryRecipes } from "@/db/schema.journal";
import {
  recipeImages,
  recipeIngredients,
  recipeInstructions,
  recipeModifications,
  recipeNotes,
  recipes,
  recipeTagRelations,
  recipeTags,
  recipeVideos,
} from "@/db/schema.recipes";
import { auth } from "@/lib/auth/auth";
import {
  deleteUnreferencedImages,
  deleteUnreferencedVideos,
} from "@/lib/file-storage/media-files";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import {
  insertIngredients,
  insertInstructions,
  savePhotoTags,
  saveRecipeTags,
} from "@/lib/recipes/recipe-writes";
import { averageRatingFor } from "@/lib/search/recipe-ratings";
import { visibleTo } from "@/lib/search/recipe-summaries";
import type {
  RecipeCreateResult,
  RecipeUpdateResult,
  RecipeWithRelations,
} from "@/lib/types/recipe-types";
import {
  keepLinkableIngredients,
  withLinkedRecipes,
} from "@/lib/utils/linked-recipes";
import { describeRecipeChanges } from "@/lib/utils/recipe-changes";
import {
  addRecipeSlugSuffix,
  generateRecipeSlug,
} from "@/lib/utils/recipe-utils";
import {
  type CreateRecipeInput,
  createRecipeSchema,
  createRecipeWithSlugSchema,
  type UpdateRecipeInput,
  updateRecipeSchema,
} from "@/lib/validations/recipe-schemas";

const logger = createOperationLogger("recipe-actions");

const newRecipeIdSchema = z.string().regex(/^[\w-]{16,40}$/);

// Timestamps are stored in whole seconds.
function toStoredSecond(date: Date): Date {
  return new Date(Math.floor(date.getTime() / 1000) * 1000);
}

// Always later than the version it replaces, so two saves in the same second
// still count as different versions.
function nextUpdatedAt(previous: Date): Date {
  return new Date(
    Math.max(toStoredSecond(new Date()).getTime(), previous.getTime() + 1000),
  );
}

async function generateUniqueSlug(
  title: string,
  ignoreRecipeId: string | null = null,
): Promise<string> {
  const baseSlug = generateRecipeSlug(title);
  let slug = baseSlug;
  let counter = 1;

  while (true) {
    const existing = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(eq(recipes.slug, slug))
      .limit(1);

    if (existing.length === 0 || existing[0].id === ignoreRecipeId) {
      return slug;
    }

    slug = addRecipeSlugSuffix(baseSlug, counter);
    counter++;
  }
}

async function findOwnRecipe(recipeId: string, userId: string) {
  const [recipe] = await db
    .select()
    .from(recipes)
    .where(and(eq(recipes.id, recipeId), eq(recipes.userId, userId)))
    .limit(1);
  return recipe ?? null;
}

// The editor picks the new recipe's id, so trying again after a lost response
// finds the recipe that was already created instead of adding a second one.
export async function createRecipe(
  rawData: CreateRecipeInput,
  requestedId: string | null = null,
): Promise<RecipeCreateResult> {
  logger.info({ rawData }, "Creating new recipe");

  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }
    const userId = session.user.id;

    const validatedData = createRecipeSchema.parse(rawData);
    const recipeId = requestedId
      ? newRecipeIdSchema.parse(requestedId)
      : nanoid();
    const alreadyCreated = requestedId
      ? await findOwnRecipe(recipeId, userId)
      : null;
    if (alreadyCreated) {
      return { success: true, data: alreadyCreated, alreadyExisted: true };
    }
    const slug = await generateUniqueSlug(validatedData.title);
    const completeData = createRecipeWithSlugSchema.parse({
      ...validatedData,
      slug,
    });

    const userExists = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (userExists.length === 0) {
      logger.warn({ userId }, "User not found in database");
      return { success: false, error: "User not found in database" };
    }

    const ingredientsToSave = await keepLinkableIngredients(
      validatedData.ingredients,
      userId,
      recipeId,
    );

    const now = toStoredSecond(new Date());
    const recipe = {
      id: recipeId,
      slug: completeData.slug,
      userId,
      title: validatedData.title,
      description: validatedData.description,
      servings: validatedData.servings,
      prepTimeMinutes: validatedData.prepTimeMinutes,
      cookTimeMinutes: validatedData.cookTimeMinutes,
      totalTimeMinutes: validatedData.totalTimeMinutes,
      difficulty: validatedData.difficulty,
      cuisine: validatedData.cuisine,
      swatch: validatedData.swatch ?? null,
      sourceUrl: validatedData.sourceUrl,
      sourceName: validatedData.sourceName,
      videoUrl: validatedData.videoUrl,
      extraNotes: validatedData.extraNotes,
      nutrition: validatedData.nutrition ?? null,
      isPublic: validatedData.isPublic,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };

    const created = db.transaction((tx) => {
      const [row] = tx.insert(recipes).values(recipe).returning().all();
      insertIngredients(tx, recipeId, ingredientsToSave);
      insertInstructions(tx, recipeId, validatedData.instructions);
      if (validatedData.tags?.length) {
        saveRecipeTags(tx, recipeId, validatedData.tags);
      }
      return row;
    });

    logger.info({ recipeId, userId }, "Recipe created successfully");
    return { success: true, data: created };
  } catch (error) {
    logError(logger, "Failed to create recipe", error);

    // Check for specific database errors
    if (error && typeof error === "object" && "code" in error) {
      switch (error.code) {
        case "SQLITE_CONSTRAINT_FOREIGNKEY":
          return {
            success: false,
            error: "Database relationship error - user not found",
          };
        case "SQLITE_CONSTRAINT_UNIQUE":
          return {
            success: false,
            error: "Recipe with this title already exists",
          };
        default:
          return { success: false, error: `Database error: ${error.code}` };
      }
    }

    return { success: false, error: "Failed to create recipe" };
  }
}

export async function getRecipeBySlug(
  slug: string,
): Promise<{ success: boolean; data?: RecipeWithRelations; error?: string }> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }

    const recipe = await db
      .select({
        recipe: recipes,
        authorName: users.name,
        averageRating: averageRatingFor(session.user.id),
      })
      .from(recipes)
      .innerJoin(users, eq(recipes.userId, users.id))
      .where(and(eq(recipes.slug, slug), visibleTo(session.user.id)))
      .limit(1);

    if (!recipe.length) {
      return { success: false, error: "Recipe not found" };
    }

    const recipeId = recipe[0].recipe.id;
    const [ingredients, instructions, images, videos, notes, tagRelations] =
      await Promise.all([
        db
          .select()
          .from(recipeIngredients)
          .where(eq(recipeIngredients.recipeId, recipeId)),
        db
          .select()
          .from(recipeInstructions)
          .where(eq(recipeInstructions.recipeId, recipeId)),
        db
          .select()
          .from(recipeImages)
          .where(eq(recipeImages.recipeId, recipeId)),
        db
          .select()
          .from(recipeVideos)
          .where(eq(recipeVideos.recipeId, recipeId)),
        db
          .select({ note: recipeNotes, authorName: users.name })
          .from(recipeNotes)
          .innerJoin(users, eq(recipeNotes.userId, users.id))
          .where(
            and(
              eq(recipeNotes.recipeId, recipeId),
              or(
                eq(recipeNotes.userId, session.user.id),
                eq(recipeNotes.isPrivate, false),
              ),
            ),
          ),
        db
          .select({ tag: recipeTags })
          .from(recipeTagRelations)
          .innerJoin(recipeTags, eq(recipeTagRelations.tagId, recipeTags.id))
          .where(eq(recipeTagRelations.recipeId, recipeId)),
      ]);

    const linkedIngredients = await withLinkedRecipes(
      ingredients,
      session.user.id,
    );

    const recipeWithRelations: RecipeWithRelations = {
      ...recipe[0].recipe,
      author: { id: recipe[0].recipe.userId, name: recipe[0].authorName },
      averageRating: recipe[0].averageRating,
      ingredients: linkedIngredients.sort(
        (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0),
      ),
      instructions: instructions.sort(
        (a, b) => (a.stepNumber || 0) - (b.stepNumber || 0),
      ),
      images: images.sort(
        (a, b) =>
          Number(b.isHero) - Number(a.isHero) ||
          (a.sortOrder || 0) - (b.sortOrder || 0),
      ),
      videos: videos.sort((a, b) => a.sortOrder - b.sortOrder),
      notes: notes
        .map((row) => ({ ...row.note, authorName: row.authorName }))
        .sort((a, b) => {
          const aDate = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bDate = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return bDate - aDate;
        }),
      tags: tagRelations.map((tr) => tr.tag),
    };

    return { success: true, data: recipeWithRelations };
  } catch (error) {
    logError(logger, "Failed to get recipe by slug", error, { slug });
    return { success: false, error: "Failed to get recipe" };
  }
}

export async function updateRecipe(
  rawData: UpdateRecipeInput,
): Promise<RecipeUpdateResult> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }

    const validatedData = updateRecipeSchema.parse(rawData);
    const {
      id: recipeId,
      ingredients,
      instructions,
      tags,
      photoTags,
      expectedUpdatedAt,
      ...recipeData
    } = validatedData;

    if (!recipeId) {
      return { success: false, error: "Recipe ID is required" };
    }

    const existingRecipe = await findOwnRecipe(recipeId, session.user.id);
    if (!existingRecipe) {
      return { success: false, error: "Recipe not found" };
    }

    const [previousIngredients, previousInstructions] = await Promise.all([
      db
        .select()
        .from(recipeIngredients)
        .where(eq(recipeIngredients.recipeId, recipeId)),
      db
        .select()
        .from(recipeInstructions)
        .where(eq(recipeInstructions.recipeId, recipeId)),
    ]);

    const titleChanged =
      recipeData.title !== undefined &&
      recipeData.title !== existingRecipe.title;
    const slug = titleChanged
      ? await generateUniqueSlug(
          recipeData.title ?? existingRecipe.title,
          recipeId,
        )
      : existingRecipe.slug;

    const changes = describeRecipeChanges({
      before: existingRecipe,
      after: recipeData,
      ingredientsBefore: previousIngredients,
      ingredientsAfter: ingredients ?? null,
      instructionsBefore: previousInstructions,
      instructionsAfter: instructions ?? null,
    });

    const ingredientsToSave = ingredients
      ? await keepLinkableIngredients(ingredients, session.user.id, recipeId)
      : null;

    const outcome = db.transaction((tx): RecipeUpdateResult => {
      const [current] = tx
        .select({ slug: recipes.slug, updatedAt: recipes.updatedAt })
        .from(recipes)
        .where(eq(recipes.id, recipeId))
        .all();
      if (!current) return { success: false, error: "Recipe not found" };
      if (
        expectedUpdatedAt &&
        toStoredSecond(expectedUpdatedAt).getTime() !==
          current.updatedAt.getTime()
      ) {
        return {
          success: false,
          error: "This recipe was changed since you opened it",
          conflict: current,
        };
      }

      const updateData = {
        title: recipeData.title ?? existingRecipe.title,
        slug,
        description: recipeData.description ?? null,
        servings: recipeData.servings ?? null,
        prepTimeMinutes: recipeData.prepTimeMinutes ?? null,
        cookTimeMinutes: recipeData.cookTimeMinutes ?? null,
        totalTimeMinutes: recipeData.totalTimeMinutes ?? null,
        difficulty: recipeData.difficulty ?? null,
        cuisine: recipeData.cuisine ?? null,
        sourceUrl: recipeData.sourceUrl ?? null,
        sourceName: recipeData.sourceName ?? null,
        videoUrl: recipeData.videoUrl ?? null,
        extraNotes: recipeData.extraNotes ?? null,
        nutrition: recipeData.nutrition ?? null,
        swatch: recipeData.swatch ?? null,
        isPublic: recipeData.isPublic ?? existingRecipe.isPublic,
        updatedAt: nextUpdatedAt(current.updatedAt),
      };

      const [updated] = tx
        .update(recipes)
        .set(updateData)
        .where(eq(recipes.id, recipeId))
        .returning()
        .all();

      if (ingredientsToSave) {
        tx.delete(recipeIngredients)
          .where(eq(recipeIngredients.recipeId, recipeId))
          .run();
        insertIngredients(tx, recipeId, ingredientsToSave);
      }

      if (instructions) {
        tx.delete(recipeInstructions)
          .where(eq(recipeInstructions.recipeId, recipeId))
          .run();
        insertInstructions(tx, recipeId, instructions);
      }

      if (photoTags) {
        savePhotoTags(tx, recipeId, photoTags, instructions?.length ?? null);
      }

      if (tags) {
        tx.delete(recipeTagRelations)
          .where(eq(recipeTagRelations.recipeId, recipeId))
          .run();
        saveRecipeTags(tx, recipeId, tags);
      }

      if (changes) {
        const [{ value: previousVersions }] = tx
          .select({ value: count() })
          .from(recipeModifications)
          .where(eq(recipeModifications.recipeId, recipeId))
          .all();
        tx.insert(recipeModifications)
          .values({
            id: nanoid(),
            recipeId,
            userId: session.user.id,
            changeType: changes.type,
            changeDescription: changes.description,
            versionNumber: previousVersions + 1,
            createdAt: new Date(),
          })
          .run();
      }

      return { success: true, data: updated };
    });

    if (!outcome.success) {
      logger.info(
        { recipeId, conflict: Boolean(outcome.conflict) },
        "Recipe wasn't updated",
      );
      return outcome;
    }

    logger.info(
      { recipeId, userId: session.user.id, change: changes?.type ?? null },
      "Recipe updated successfully",
    );
    return outcome;
  } catch (error) {
    logError(logger, "Failed to update recipe", error);
    return { success: false, error: "Failed to update recipe" };
  }
}

export async function deleteRecipe(recipeId: string) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }

    const existingRecipe = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(and(eq(recipes.id, recipeId), eq(recipes.userId, session.user.id)))
      .limit(1);

    if (!existingRecipe.length) {
      return { success: false, error: "Recipe not found" };
    }

    // Get all images associated with this recipe BEFORE deleting
    const imagesToDelete = await db
      .select({ filename: recipeImages.filename })
      .from(recipeImages)
      .where(eq(recipeImages.recipeId, recipeId));
    const videosToDelete = await db
      .select({ filename: recipeVideos.filename })
      .from(recipeVideos)
      .where(eq(recipeVideos.recipeId, recipeId));

    db.transaction((tx) => {
      tx.delete(recipeTagRelations)
        .where(eq(recipeTagRelations.recipeId, recipeId))
        .run();
      tx.delete(recipeNotes).where(eq(recipeNotes.recipeId, recipeId)).run();
      tx.update(journalEntryRecipes)
        .set({ recipeId: null })
        .where(eq(journalEntryRecipes.recipeId, recipeId))
        .run();
      tx.delete(recipeImages).where(eq(recipeImages.recipeId, recipeId)).run();
      tx.delete(recipeVideos).where(eq(recipeVideos.recipeId, recipeId)).run();
      tx.delete(recipeInstructions)
        .where(eq(recipeInstructions.recipeId, recipeId))
        .run();
      tx.delete(recipeIngredients)
        .where(eq(recipeIngredients.recipeId, recipeId))
        .run();
      tx.delete(recipes).where(eq(recipes.id, recipeId)).run();
    });

    // The rows are gone by now, so files nothing else uses can go too.
    await deleteUnreferencedImages(imagesToDelete.map((row) => row.filename));
    await deleteUnreferencedVideos(
      videosToDelete.flatMap((row) => (row.filename ? [row.filename] : [])),
    );

    logger.info(
      { recipeId, userId: session.user.id, imageCount: imagesToDelete.length },
      "Recipe deleted successfully",
    );
    revalidatePath("/", "layout");
    return { success: true };
  } catch (error) {
    logError(logger, "Failed to delete recipe", error, { recipeId });
    return { success: false, error: "Failed to delete recipe" };
  }
}
