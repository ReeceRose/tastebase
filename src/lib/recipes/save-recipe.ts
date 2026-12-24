import {
  createRecipe,
  getRecipeBySlug,
  updateRecipe,
} from "@/lib/server-actions/recipe-actions";
import { attachImagesToRecipe } from "@/lib/server-actions/recipe-image-actions";
import {
  attachVideoEmbedsToRecipe,
  attachVideosToRecipe,
} from "@/lib/server-actions/recipe-video-actions";
import {
  type NewRecipeSaveAttempt,
  type RecipeSaveAttempt,
  type RecipeSaveOutcome,
  RecipeSaveStatus,
  type SavedRecipeRef,
} from "@/lib/types/recipe-save-types";
import type {
  PendingVideoEmbed,
  RecipeSaveConflict,
  RecipeWithRelations,
} from "@/lib/types/recipe-types";
import { mimeTypeFor } from "@/lib/utils/recipe-editor-values";
import { videoWatchUrl } from "@/lib/utils/video-embed";

const CONNECTION_LOST =
  "Couldn't reach Tastebase, so this may not have saved. Everything is still here. Check your connection, then try again.";
const SIGNED_OUT =
  "You're signed out, so this didn't save. Everything is still here. Sign in from another tab, then try again.";
const SERVER_SIGNED_OUT = "Authentication required";

// Saved photos and videos by the key the editor knows them by.
type AttachedMedia = Map<string, string>;

function savedOutcome(saved: SavedRecipeRef): RecipeSaveOutcome {
  return {
    status: RecipeSaveStatus.SAVED,
    saved,
    conflict: null,
    error: null,
    connectionLost: false,
  };
}

function failedOutcome(error: string | null): RecipeSaveOutcome {
  return {
    status: RecipeSaveStatus.FAILED,
    saved: null,
    conflict: null,
    error:
      error === SERVER_SIGNED_OUT
        ? SIGNED_OUT
        : (error ?? "That didn't save. Everything is still here. Try again."),
    connectionLost: false,
  };
}

function lostOutcome(): RecipeSaveOutcome {
  return { ...failedOutcome(CONNECTION_LOST), connectionLost: true };
}

function conflictOutcome(conflict: RecipeSaveConflict): RecipeSaveOutcome {
  return {
    status: RecipeSaveStatus.CONFLICT,
    saved: null,
    conflict,
    error: null,
    connectionLost: false,
  };
}

function embedKey(embed: PendingVideoEmbed): string {
  return videoWatchUrl(embed.url) ?? embed.url;
}

function attachedMediaOf(recipe: RecipeWithRelations): AttachedMedia {
  const attached: AttachedMedia = new Map();
  for (const image of recipe.images) attached.set(image.filename, image.id);
  for (const video of recipe.videos) {
    const key = video.filename ?? video.embedUrl;
    if (key) attached.set(key, video.id);
  }
  return attached;
}

async function attachMedia(
  recipeId: string,
  { data, photoTags, media }: NewRecipeSaveAttempt,
  attached: AttachedMedia,
): Promise<boolean> {
  const tagFor = (key: string) => photoTags.find((tag) => tag.photo === key);
  const images = media.images.filter((image) => !attached.has(image.filename));
  const videos = media.videos.filter((video) => !attached.has(video.filename));
  const embeds = media.embeds.filter((embed) => !attached.has(embedKey(embed)));

  const results = await Promise.all([
    images.length === 0
      ? { success: true }
      : attachImagesToRecipe({
          recipeId,
          altText: data.title,
          images: images.map((image) => {
            const tag = tagFor(image.filename);
            return {
              filename: image.filename,
              originalName: image.originalName,
              mimeType: mimeTypeFor(image.filename),
              fileSize: image.fileSize,
              width: image.width,
              height: image.height,
              photoRole: tag?.role ?? null,
              stepNumbers: tag?.stepNumbers ?? [],
            };
          }),
        }).catch(() => ({ success: false })),
    videos.length === 0
      ? { success: true }
      : attachVideosToRecipe({
          recipeId,
          videos: videos.map((video) => ({
            filename: video.filename,
            originalName: video.originalName,
            fileSize: video.fileSize,
            durationSeconds: video.durationSeconds,
            title: video.title,
            stepNumbers: tagFor(video.filename)?.stepNumbers ?? [],
          })),
        }).catch(() => ({ success: false })),
    embeds.length === 0
      ? { success: true }
      : attachVideoEmbedsToRecipe({
          recipeId,
          embeds: embeds.map((embed) => ({
            ...embed,
            stepNumbers: tagFor(embed.url)?.stepNumbers ?? [],
          })),
        }).catch(() => ({ success: false })),
  ]);
  return results.every((result) => result.success);
}

async function finishWithMedia(
  saved: SavedRecipeRef,
  attempt: NewRecipeSaveAttempt,
  attached: AttachedMedia,
): Promise<RecipeSaveOutcome> {
  if (await attachMedia(saved.id, attempt, attached)) {
    return savedOutcome(saved);
  }
  return {
    status: RecipeSaveStatus.MEDIA_FAILED,
    saved,
    conflict: null,
    error:
      "The recipe is saved, but some photos or videos didn't attach. Try again, or open the recipe without them.",
    connectionLost: false,
  };
}

export async function saveExistingRecipe({
  recipeId,
  data,
  photoTags,
  expectedUpdatedAt,
}: RecipeSaveAttempt): Promise<RecipeSaveOutcome> {
  const result = await updateRecipe({
    ...data,
    id: recipeId,
    expectedUpdatedAt,
    photoTags: photoTags.map((tag) => ({
      imageId: tag.photo,
      role: tag.role,
      stepNumbers: tag.stepNumbers,
    })),
  }).catch(() => null);
  if (!result) return lostOutcome();
  if (result.conflict) return conflictOutcome(result.conflict);
  if (!result.success || !result.data) {
    return failedOutcome(result.error ?? null);
  }
  return savedOutcome(result.data);
}

// Safe to call again after any failure. Creating with the same id returns the
// recipe from the earlier try, which is then updated and given only the photos
// and videos it's missing.
export async function saveNewRecipe(
  attempt: NewRecipeSaveAttempt,
): Promise<RecipeSaveOutcome> {
  const created = await createRecipe(attempt.data, attempt.recipeId).catch(
    () => null,
  );
  if (!created) return lostOutcome();
  if (!created.success || !created.data) {
    return failedOutcome(created.error ?? null);
  }
  if (!created.alreadyExisted) {
    return finishWithMedia(created.data, attempt, new Map());
  }

  const current = await getRecipeBySlug(created.data.slug).catch(() => null);
  if (!current) return lostOutcome();
  if (!current.data) return failedOutcome(current.error ?? null);

  const attached = attachedMediaOf(current.data);
  const embedKeys = new Map(
    attempt.media.embeds.map((embed) => [embed.url, embedKey(embed)]),
  );
  const updated = await saveExistingRecipe({
    ...attempt,
    recipeId: created.data.id,
    expectedUpdatedAt: attempt.expectedUpdatedAt ?? created.data.createdAt,
    photoTags: attempt.photoTags.flatMap((tag) => {
      const id = attached.get(embedKeys.get(tag.photo) ?? tag.photo);
      return id ? [{ ...tag, photo: id }] : [];
    }),
  });
  if (!updated.saved) return updated;
  return finishWithMedia(updated.saved, attempt, attached);
}
