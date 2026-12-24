"use server";

import { and, count, desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { headers } from "next/headers";
import { db } from "@/db";
import { recipeImages, recipes } from "@/db/schema.recipes";
import { auth } from "@/lib/auth/auth";
import { type FileValidationError, saveRecipeImage } from "@/lib/file-storage";
import {
  deleteUnreferencedImages,
  imagesInUse,
  storedImageExists,
} from "@/lib/file-storage/media-files";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import { PhotoRole } from "@/lib/types";
import {
  type AttachRecipeImageInput,
  type AttachRecipeImagesInput,
  attachRecipeImageSchema,
  attachRecipeImagesSchema,
} from "@/lib/validations/recipe-schemas";

const logger = createOperationLogger("recipe-image-actions");

const PHOTO_USED = "One of those photos is already used";
const PHOTO_GONE = "Those photos are no longer stored. Add them again.";

export async function uploadRecipeImage(formData: FormData) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      logger.warn("Unauthorized recipe image upload attempt");
      return { success: false, error: "Unauthorized" };
    }

    logger.info({ userId: session.user.id }, "Processing recipe image upload");

    const file = formData.get("file") as File;

    if (!file) {
      logger.warn(
        { userId: session.user.id },
        "No file provided in upload request",
      );
      return { success: false, error: "No file provided" };
    }

    const result = await saveRecipeImage(file);

    if ("error" in result) {
      const error = result as FileValidationError;
      logger.warn({ userId: session.user.id, error: error.code }, error.error);
      return {
        success: false,
        error: error.error,
        code: error.code,
      };
    }

    logger.info(
      {
        userId: session.user.id,
        filename: result.filename,
        originalName: result.originalName,
        fileSize: result.fileSize,
      },
      "Recipe image uploaded successfully",
    );

    return {
      success: true,
      file: {
        filename: result.filename,
        originalName: result.originalName,
        mimeType: result.mimeType,
        fileSize: result.fileSize,
        width: result.width,
        height: result.height,
        variants: result.variants,
        url: `/api/recipes/images/${result.filename}`,
        thumbnailUrl: `/api/recipes/images/${result.filename}?size=thumbnail`,
        smallUrl: `/api/recipes/images/${result.filename}?size=small`,
      },
    };
  } catch (error) {
    logError(logger, "Recipe image upload failed", error);
    return { success: false, error: "Internal server error" };
  }
}

// The first image becomes the hero. One request and one transaction, however
// many photos a new recipe brings with it.
export async function attachImagesToRecipe(rawData: AttachRecipeImagesInput) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }

    const {
      recipeId,
      altText,
      images: requested,
    } = attachRecipeImagesSchema.parse(rawData);

    const [recipe] = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(and(eq(recipes.id, recipeId), eq(recipes.userId, session.user.id)))
      .limit(1);

    if (!recipe) {
      return { success: false, error: "Recipe not found" };
    }

    // A retry after a dropped connection may ask for photos already attached
    const existing = await db
      .select({ filename: recipeImages.filename })
      .from(recipeImages)
      .where(eq(recipeImages.recipeId, recipeId));
    const attached = new Set(existing.map((image) => image.filename));
    const wanted = requested.filter((image) => !attached.has(image.filename));
    if (wanted.length === 0) return { success: true };

    const filenames = wanted.map((image) => image.filename);
    if (
      new Set(filenames).size !== filenames.length ||
      (await imagesInUse(filenames)).size > 0
    ) {
      return { success: false, error: PHOTO_USED };
    }
    const present = await Promise.all(filenames.map(storedImageExists));
    const images = wanted.filter((_, index) => present[index]);
    if (images.length === 0) {
      return { success: false, error: PHOTO_GONE };
    }
    const existingCount = existing.length;

    const uploadedAt = new Date();
    db.transaction((tx) => {
      tx.update(recipeImages)
        .set({ isHero: false })
        .where(eq(recipeImages.recipeId, recipeId))
        .run();
      tx.insert(recipeImages)
        .values(
          images.map((image, index) => ({
            id: nanoid(),
            recipeId,
            filename: image.filename,
            originalName: image.originalName,
            mimeType: image.mimeType,
            fileSize: image.fileSize,
            width: image.width,
            height: image.height,
            altText,
            isHero: index === 0,
            sortOrder: existingCount + index,
            photoRole: image.photoRole,
            stepNumbers:
              image.photoRole === PhotoRole.STEP ? image.stepNumbers : [],
            uploadedAt,
          })),
        )
        .run();
    });

    logger.info(
      { recipeId, userId: session.user.id, count: images.length },
      "Recipe images attached successfully",
    );
    if (images.length < wanted.length) {
      return { success: false, error: "Some photos are no longer stored" };
    }
    return { success: true };
  } catch (error) {
    logError(logger, "Failed to attach images to recipe", error);
    return { success: false, error: "Failed to attach images to recipe" };
  }
}

export async function attachImageToRecipe(rawData: AttachRecipeImageInput) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }

    const validatedData = attachRecipeImageSchema.parse(rawData);

    // Verify recipe exists and belongs to user
    const recipeExists = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(
        and(
          eq(recipes.id, validatedData.recipeId),
          eq(recipes.userId, session.user.id),
        ),
      )
      .limit(1);

    if (!recipeExists.length) {
      return { success: false, error: "Recipe not found" };
    }

    if ((await imagesInUse([validatedData.filename])).size > 0) {
      return { success: false, error: PHOTO_USED };
    }
    if (!(await storedImageExists(validatedData.filename))) {
      return { success: false, error: PHOTO_GONE };
    }

    const [{ value: sortOrder }] = await db
      .select({ value: count() })
      .from(recipeImages)
      .where(eq(recipeImages.recipeId, validatedData.recipeId));

    const image = db.transaction((tx) => {
      if (validatedData.isHero) {
        tx.update(recipeImages)
          .set({ isHero: false })
          .where(eq(recipeImages.recipeId, validatedData.recipeId))
          .run();
      }
      return tx
        .insert(recipeImages)
        .values({
          id: nanoid(),
          recipeId: validatedData.recipeId,
          filename: validatedData.filename,
          originalName: validatedData.originalName,
          mimeType: validatedData.mimeType,
          fileSize: validatedData.fileSize,
          width: validatedData.width,
          height: validatedData.height,
          altText: validatedData.altText,
          isHero: validatedData.isHero,
          sortOrder,
          photoRole: validatedData.photoRole ?? null,
          stepNumbers:
            validatedData.photoRole === PhotoRole.STEP
              ? (validatedData.stepNumbers ?? [])
              : [],
          uploadedAt: new Date(),
        })
        .returning()
        .get();
    });

    logger.info(
      {
        imageId: image.id,
        recipeId: validatedData.recipeId,
        userId: session.user.id,
      },
      "Recipe image attached successfully",
    );

    return { success: true, data: image };
  } catch (error) {
    logError(logger, "Failed to attach image to recipe", error);
    return { success: false, error: "Failed to attach image to recipe" };
  }
}

export async function deleteRecipeImage(imageId: string) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }

    // Verify image exists and user owns the recipe
    const existingImage = await db
      .select({
        image: recipeImages,
        recipe: recipes,
      })
      .from(recipeImages)
      .innerJoin(recipes, eq(recipeImages.recipeId, recipes.id))
      .where(
        and(eq(recipeImages.id, imageId), eq(recipes.userId, session.user.id)),
      )
      .limit(1);

    if (!existingImage.length) {
      return { success: false, error: "Image not found" };
    }

    const filename = existingImage[0].image.filename;
    const recipeId = existingImage[0].image.recipeId;

    // Delete database record first
    await db.delete(recipeImages).where(eq(recipeImages.id, imageId));

    // Check if this was the only image, and if so, check for remaining images to set as hero
    const remainingImages = await db
      .select()
      .from(recipeImages)
      .where(eq(recipeImages.recipeId, recipeId));

    // If there's exactly one image left and no hero image, make it the hero
    if (remainingImages.length === 1 && !remainingImages[0].isHero) {
      await db
        .update(recipeImages)
        .set({ isHero: true })
        .where(eq(recipeImages.id, remainingImages[0].id));

      logger.info(
        { imageId: remainingImages[0].id, recipeId },
        "Set remaining image as hero image",
      );
    }

    // Clean up image files AFTER database deletion succeeds
    await deleteUnreferencedImages([filename]);

    logger.info(
      {
        imageId,
        recipeId: existingImage[0].image.recipeId,
        userId: session.user.id,
      },
      "Recipe image deleted successfully",
    );

    return { success: true };
  } catch (error) {
    logError(logger, "Failed to delete recipe image", error, { imageId });
    return { success: false, error: "Failed to delete recipe image" };
  }
}

export async function getRecipeImages(recipeId: string) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }

    // Verify recipe exists and belongs to user
    const recipeExists = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(and(eq(recipes.id, recipeId), eq(recipes.userId, session.user.id)))
      .limit(1);

    if (!recipeExists.length) {
      return { success: false, error: "Recipe not found" };
    }

    const images = await db
      .select()
      .from(recipeImages)
      .where(eq(recipeImages.recipeId, recipeId))
      .orderBy(desc(recipeImages.isHero), recipeImages.sortOrder);

    // Auto-fix: If there's exactly one image and no hero image, make it the hero
    if (images.length === 1 && !images[0].isHero) {
      await db
        .update(recipeImages)
        .set({ isHero: true })
        .where(eq(recipeImages.id, images[0].id));

      // Update the returned data to reflect the change
      images[0].isHero = true;

      logger.info(
        { imageId: images[0].id, recipeId },
        "Auto-set single image as hero image",
      );
    }

    return { success: true, data: images };
  } catch (error) {
    logError(logger, "Failed to get recipe images", error, { recipeId });
    return { success: false, error: "Failed to get recipe images" };
  }
}

export async function reorderRecipeImages(
  recipeId: string,
  imageIds: string[],
) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }

    // Verify recipe exists and belongs to user
    const recipeExists = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(and(eq(recipes.id, recipeId), eq(recipes.userId, session.user.id)))
      .limit(1);

    if (!recipeExists.length) {
      return { success: false, error: "Recipe not found" };
    }

    // The first photo in the order is the main photo
    db.transaction((tx) => {
      for (let i = 0; i < imageIds.length; i++) {
        tx.update(recipeImages)
          .set({ sortOrder: i, isHero: i === 0 })
          .where(
            and(
              eq(recipeImages.id, imageIds[i]),
              eq(recipeImages.recipeId, recipeId),
            ),
          )
          .run();
      }
    });

    logger.info(
      {
        recipeId,
        imageCount: imageIds.length,
        userId: session.user.id,
      },
      "Recipe images reordered successfully",
    );

    return { success: true };
  } catch (error) {
    logError(logger, "Failed to reorder recipe images", error, { recipeId });
    return { success: false, error: "Failed to reorder recipe images" };
  }
}
