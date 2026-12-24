import { stat } from "node:fs/promises";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { journalPhotos } from "@/db/schema.journal";
import { recipeImages, recipeVideos } from "@/db/schema.recipes";
import { deleteRecipeImage, getRecipeImagePath } from "@/lib/file-storage";
import { deleteRecipeVideo } from "@/lib/file-storage/videos";
import { createOperationLogger } from "@/lib/logging/logger";

const logger = createOperationLogger("media-files");

export async function storedImageExists(filename: string): Promise<boolean> {
  const info = await stat(getRecipeImagePath(filename)).catch(() => null);
  return info?.isFile() ?? false;
}

// Photos a recipe or journal entry already points at. Letting a second one use
// the same file would delete it for both when either is removed.
export async function imagesInUse(filenames: string[]): Promise<Set<string>> {
  if (filenames.length === 0) return new Set();
  const [onRecipes, inJournal] = await Promise.all([
    db
      .select({ filename: recipeImages.filename })
      .from(recipeImages)
      .where(inArray(recipeImages.filename, filenames)),
    db
      .select({ filename: journalPhotos.filename })
      .from(journalPhotos)
      .where(inArray(journalPhotos.filename, filenames)),
  ]);
  return new Set([...onRecipes, ...inJournal].map((row) => row.filename));
}

export async function videosInUse(filenames: string[]): Promise<Set<string>> {
  if (filenames.length === 0) return new Set();
  const rows = await db
    .select({ filename: recipeVideos.filename })
    .from(recipeVideos)
    .where(inArray(recipeVideos.filename, filenames));
  return new Set(rows.flatMap((row) => (row.filename ? [row.filename] : [])));
}

// Call these after the rows are gone. A file another row still uses is kept.
export async function deleteUnreferencedImages(
  filenames: string[],
): Promise<void> {
  const used = await imagesInUse(filenames);
  for (const filename of new Set(filenames)) {
    if (used.has(filename)) continue;
    await deleteRecipeImage(filename).catch((error) =>
      logger.warn({ filename, error }, "Failed to delete photo file"),
    );
  }
}

export async function deleteUnreferencedVideos(
  filenames: string[],
): Promise<void> {
  const used = await videosInUse(filenames);
  for (const filename of new Set(filenames)) {
    if (used.has(filename)) continue;
    await deleteRecipeVideo(filename).catch((error) =>
      logger.warn({ filename, error }, "Failed to delete video file"),
    );
  }
}
