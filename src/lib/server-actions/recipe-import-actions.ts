"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth/auth";
import { PageFetchError, parseImportUrl } from "@/lib/import/fetch-page";
import {
  attachImportedPhoto,
  saveSuggestedPhoto,
} from "@/lib/import/import-image";
import {
  importRecipeFromImage,
  importRecipeFromPage,
  importRecipeFromText,
  importRecipeFromUrl,
} from "@/lib/import/import-recipe";
import { saveSuggestedVideo } from "@/lib/import/import-video";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import { findSavedRecipe } from "@/lib/search/saved-recipe-lookup";
import type { ServerActionResult } from "@/lib/server-actions/utils";
import type {
  CapturedPage,
  ImportedVideo,
  PhotoSuggestion,
  RecipeImportResult,
  SavedRecipeMatch,
  SuggestedPhotoOutcome,
  SuggestedVideoOutcome,
} from "@/lib/types/import-types";
import { mapWithLimit } from "@/lib/utils/map-with-limit";
import { checkImportedEmbeds } from "@/lib/video-embeds/import-embeds";

const logger = createOperationLogger("recipe-import-actions");

const MAX_TEXT_LENGTH = 100000;
const MAX_PAGE_HTML_LENGTH = 5 * 1024 * 1024;
const MAX_IMAGE_BYTES = 9.5 * 1024 * 1024;
const MAX_SUGGESTED_PHOTOS_PER_REQUEST = 12;
const SUGGESTED_PHOTO_CONCURRENCY = 4;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

async function requireUserId(): Promise<string | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user?.id ?? null;
}

export async function importRecipeFromUrlAction(
  url: string,
): Promise<ServerActionResult<RecipeImportResult>> {
  const userId = await requireUserId();
  if (!userId) {
    return { success: false, error: "Authentication required" };
  }

  try {
    const result = await checkImportedEmbeds(await importRecipeFromUrl(url));
    return { success: true, data: await attachImportedPhoto(result, null) };
  } catch (error) {
    if (error instanceof PageFetchError) {
      return { success: false, error: error.message };
    }
    logError(logger, "URL import failed", error, { userId });
    return {
      success: false,
      error:
        "Couldn't import from that link. Try pasting the recipe text instead.",
    };
  }
}

// Reads a saved recipe's source page again so the editor can compare it.
// Unlike a new import, nothing is downloaded: the recipe keeps its photos.
export async function fetchRecipeSourceUpdateAction(
  sourceUrl: string,
): Promise<ServerActionResult<RecipeImportResult>> {
  const userId = await requireUserId();
  if (!userId) {
    return { success: false, error: "Authentication required" };
  }

  try {
    return { success: true, data: await importRecipeFromUrl(sourceUrl) };
  } catch (error) {
    if (error instanceof PageFetchError) {
      return { success: false, error: error.message };
    }
    logError(logger, "Source refresh failed", error, { userId });
    return {
      success: false,
      error: "Couldn't read the recipe's page. Try again later.",
    };
  }
}

export async function importRecipeFromPageAction(
  page: CapturedPage,
): Promise<ServerActionResult<RecipeImportResult>> {
  const userId = await requireUserId();
  if (!userId) {
    return { success: false, error: "Authentication required" };
  }
  if (page.html.length > MAX_PAGE_HTML_LENGTH) {
    return { success: false, error: "The page is too large to import" };
  }

  try {
    const pageUrl = parseImportUrl(page.url).toString();
    const result = await checkImportedEmbeds(
      importRecipeFromPage({ url: pageUrl, html: page.html }),
    );
    return {
      success: true,
      data: await attachImportedPhoto(result, page.image),
    };
  } catch (error) {
    if (error instanceof PageFetchError) {
      return { success: false, error: error.message };
    }
    logError(logger, "Extension page import failed", error, { userId });
    return {
      success: false,
      error: "Couldn't read a recipe from that page. Try pasting the text.",
    };
  }
}

export async function importRecipeFromTextAction(
  text: string,
): Promise<ServerActionResult<RecipeImportResult>> {
  const userId = await requireUserId();
  if (!userId) {
    return { success: false, error: "Authentication required" };
  }

  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return { success: false, error: "Paste some recipe text first" };
  }
  if (trimmed.length > MAX_TEXT_LENGTH) {
    return { success: false, error: "That text is too long to import" };
  }

  try {
    return { success: true, data: importRecipeFromText(trimmed) };
  } catch (error) {
    logError(logger, "Text import failed", error, { userId });
    return { success: false, error: "Couldn't parse that text" };
  }
}

export async function importRecipeFromImageAction(
  formData: FormData,
): Promise<ServerActionResult<RecipeImportResult>> {
  const userId = await requireUserId();
  if (!userId) {
    return { success: false, error: "Authentication required" };
  }

  const file = formData.get("image");
  if (!(file instanceof File)) {
    return { success: false, error: "Choose an image to import" };
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { success: false, error: "Use a JPEG, PNG or WebP image" };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { success: false, error: "Images must be smaller than 9.5 MB" };
  }

  try {
    const image = Buffer.from(await file.arrayBuffer());
    return { success: true, data: await importRecipeFromImage(image) };
  } catch (error) {
    logError(logger, "Image import failed", error, { userId });
    return { success: false, error: "Couldn't read a recipe from that image" };
  }
}

async function importSuggestedPhoto(
  photo: PhotoSuggestion,
  userId: string,
): Promise<SuggestedPhotoOutcome> {
  const failed = (error: string) => ({ url: photo.url, image: null, error });
  try {
    parseImportUrl(photo.url);
    const image = await saveSuggestedPhoto(photo);
    return image
      ? { url: photo.url, image, error: null }
      : failed("That image is too small to use");
  } catch (error) {
    if (error instanceof PageFetchError) {
      return failed("That photo couldn't be downloaded");
    }
    logError(logger, "Suggested photo import failed", error, { userId });
    return failed("That photo couldn't be added");
  }
}

// Next.js runs a client's server actions one after another, so photos are
// sent in batches and processed in parallel here.
export async function importSuggestedPhotosAction(
  photos: PhotoSuggestion[],
): Promise<ServerActionResult<SuggestedPhotoOutcome[]>> {
  const userId = await requireUserId();
  if (!userId) {
    return { success: false, error: "Authentication required" };
  }
  if (photos.length > MAX_SUGGESTED_PHOTOS_PER_REQUEST) {
    return { success: false, error: "Too many photos at once" };
  }

  const outcomes = await mapWithLimit(
    photos,
    SUGGESTED_PHOTO_CONCURRENCY,
    (photo) => importSuggestedPhoto(photo, userId),
  );
  return { success: true, data: outcomes };
}

// One video per request: they can take a while to download, and the editor
// shows each one's progress on its own.
export async function importSuggestedVideoAction(
  video: ImportedVideo,
): Promise<ServerActionResult<SuggestedVideoOutcome>> {
  const userId = await requireUserId();
  if (!userId) {
    return { success: false, error: "Authentication required" };
  }
  const failed = (error: string) => ({
    success: true as const,
    data: { url: video.url, video: null, error },
  });
  try {
    parseImportUrl(video.url);
    const saved = await saveSuggestedVideo(video);
    return saved
      ? { success: true, data: { url: video.url, video: saved, error: null } }
      : failed("That file isn't a video Tastebase can play");
  } catch (error) {
    if (error instanceof PageFetchError) {
      return failed(error.message);
    }
    logError(logger, "Suggested video import failed", error, { userId });
    return failed("That video couldn't be added");
  }
}

export async function findSavedRecipeAction(
  sourceUrl: string,
): Promise<ServerActionResult<SavedRecipeMatch | null>> {
  const userId = await requireUserId();
  if (!userId) {
    return { success: false, error: "Authentication required" };
  }
  try {
    return { success: true, data: await findSavedRecipe(userId, sourceUrl) };
  } catch (error) {
    logError(logger, "Saved recipe lookup failed", error, { userId });
    return { success: false, error: "Couldn't check for saved copies" };
  }
}
