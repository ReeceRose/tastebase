import type {
  PendingMedia,
  RecipeSaveConflict,
  SavedPhotoTag,
} from "@/lib/types/recipe-types";
import type { CreateRecipeInput } from "@/lib/validations/recipe-schemas";

export enum RecipeSaveStatus {
  SAVED = "saved",
  CONFLICT = "conflict",
  FAILED = "failed",
  // The recipe is saved, but its photos or videos didn't attach.
  MEDIA_FAILED = "media-failed",
}

export interface SavedRecipeRef {
  id: string;
  slug: string;
  updatedAt: Date;
}

export interface RecipeSaveOutcome {
  status: RecipeSaveStatus;
  saved: SavedRecipeRef | null;
  conflict: RecipeSaveConflict | null;
  error: string | null;
  // No answer came back, so the save may or may not have gone through.
  connectionLost: boolean;
}

export interface RecipeSaveAttempt {
  recipeId: string;
  data: CreateRecipeInput;
  photoTags: SavedPhotoTag[];
  // The version these edits started from. Null for a recipe that hasn't been
  // created yet.
  expectedUpdatedAt: Date | null;
}

export interface NewRecipeSaveAttempt extends RecipeSaveAttempt {
  media: PendingMedia;
}

export interface MediaCheck {
  media: PendingMedia;
  // Filenames that are no longer stored on the server.
  missing: string[];
}
