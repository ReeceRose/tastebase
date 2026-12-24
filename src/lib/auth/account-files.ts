import { eq } from "drizzle-orm";
import { db } from "@/db";
import { journalEntries, journalPhotos } from "@/db/schema.journal";
import { recipeImages, recipes, recipeVideos } from "@/db/schema.recipes";
import {
  deleteUnreferencedImages,
  deleteUnreferencedVideos,
} from "@/lib/file-storage/media-files";
import { createOperationLogger } from "@/lib/logging/logger";

const logger = createOperationLogger("account-files");

interface AccountFiles {
  images: string[];
  videos: string[];
}

const waiting = new Map<string, AccountFiles>();

// Deleting the account takes its rows with it, so the filenames are noted
// first. The files go only once the account is really gone.
export async function rememberAccountFiles(userId: string): Promise<void> {
  const [recipePhotos, entryPhotos, videos] = await Promise.all([
    db
      .select({ filename: recipeImages.filename })
      .from(recipeImages)
      .innerJoin(recipes, eq(recipeImages.recipeId, recipes.id))
      .where(eq(recipes.userId, userId)),
    db
      .select({ filename: journalPhotos.filename })
      .from(journalPhotos)
      .innerJoin(journalEntries, eq(journalPhotos.entryId, journalEntries.id))
      .where(eq(journalEntries.userId, userId)),
    db
      .select({ filename: recipeVideos.filename })
      .from(recipeVideos)
      .innerJoin(recipes, eq(recipeVideos.recipeId, recipes.id))
      .where(eq(recipes.userId, userId)),
  ]);
  waiting.set(userId, {
    images: [...recipePhotos, ...entryPhotos].map((photo) => photo.filename),
    videos: videos.flatMap((video) => (video.filename ? [video.filename] : [])),
  });
}

export async function deleteAccountFiles(userId: string): Promise<void> {
  const files = waiting.get(userId);
  if (!files) return;
  waiting.delete(userId);
  await deleteUnreferencedImages(files.images);
  await deleteUnreferencedVideos(files.videos);
  logger.info(
    { userId, images: files.images.length, videos: files.videos.length },
    "Deleted the files of a closed account",
  );
}
