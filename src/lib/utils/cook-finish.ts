import { z } from "zod";
import type { CookFinish } from "@/lib/types/cook-types";
import { COOK_SESSION_MAX_AGE_MS } from "@/lib/utils/cook-session";
import { journalPhotoSchema } from "@/lib/validations/journal-schemas";

const cookFinishSchema = z.object({
  entryId: z.string().min(1),
  cookedOn: z.string().min(1),
  timesCooked: z.number().int().min(1),
  rating: z.number().int().min(1).max(5).nullable(),
  content: z.string(),
  photos: z.array(journalPhotoSchema),
  onlyMe: z.boolean(),
  savedAt: z.number(),
});

export function cookFinishKey(recipeId: string): string {
  return `tastebase:cook-finish:${recipeId}`;
}

export function parseCookFinish(
  raw: string | null,
  now: number,
): CookFinish | null {
  if (!raw) return null;
  try {
    const { data } = cookFinishSchema.safeParse(JSON.parse(raw));
    if (!data || now - data.savedAt > COOK_SESSION_MAX_AGE_MS) return null;
    return data;
  } catch {
    return null;
  }
}

export function readCookFinish(recipeId: string): CookFinish | null {
  try {
    return parseCookFinish(
      window.sessionStorage.getItem(cookFinishKey(recipeId)),
      Date.now(),
    );
  } catch {
    return null;
  }
}

export function saveCookFinish(recipeId: string, finish: CookFinish): void {
  try {
    window.sessionStorage.setItem(
      cookFinishKey(recipeId),
      JSON.stringify(finish),
    );
  } catch {
    return;
  }
}

export function clearCookFinish(recipeId: string): void {
  try {
    window.sessionStorage.removeItem(cookFinishKey(recipeId));
  } catch {
    return;
  }
}

export function isBlankFinish(finish: CookFinish): boolean {
  return (
    finish.rating === null &&
    !finish.content.trim() &&
    finish.photos.length === 0
  );
}

export function timesCookedLine(timesCooked: number): string {
  return timesCooked > 1
    ? `You've made this ${timesCooked} times now.`
    : "That's your first time making this.";
}
