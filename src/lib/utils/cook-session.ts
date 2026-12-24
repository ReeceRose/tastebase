import { z } from "zod";
import type { CookSession } from "@/lib/types/cook-types";

export const COOK_SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000;

const cookSessionSchema = z.object({
  step: z.number().int().min(0),
  timers: z.array(
    z.object({
      stepId: z.string(),
      label: z.string(),
      endsAt: z.number(),
    }),
  ),
  savedAt: z.number(),
});

export function cookSessionKey(recipeId: string): string {
  return `tastebase:cook:${recipeId}`;
}

export function parseCookSession(
  raw: string | null,
  stepCount: number,
  now: number,
): CookSession | null {
  if (!raw) return null;
  try {
    const { data } = cookSessionSchema.safeParse(JSON.parse(raw));
    if (!data) return null;
    const lastUsed = Math.max(
      data.savedAt,
      ...data.timers.map((timer) => timer.endsAt),
    );
    if (now - lastUsed > COOK_SESSION_MAX_AGE_MS) return null;
    return { ...data, step: Math.min(data.step, Math.max(stepCount - 1, 0)) };
  } catch {
    return null;
  }
}

export function readCookSession(
  recipeId: string,
  stepCount: number,
): CookSession | null {
  try {
    return parseCookSession(
      window.sessionStorage.getItem(cookSessionKey(recipeId)),
      stepCount,
      Date.now(),
    );
  } catch {
    return null;
  }
}

export function saveCookSession(recipeId: string, session: CookSession): void {
  try {
    if (session.step === 0 && session.timers.length === 0) {
      window.sessionStorage.removeItem(cookSessionKey(recipeId));
      return;
    }
    window.sessionStorage.setItem(
      cookSessionKey(recipeId),
      JSON.stringify(session),
    );
  } catch {
    return;
  }
}
