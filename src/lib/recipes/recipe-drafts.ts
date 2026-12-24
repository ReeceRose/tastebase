import { emptyMedia } from "@/lib/recipes/draft-media";
import type {
  RecipeDraftSnapshot,
  StoredRecipeDraft,
} from "@/lib/types/recipe-types";

const MAX_DRAFTS = 10;

function parseDraft(raw: string | null): RecipeDraftSnapshot | null {
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw) as Partial<RecipeDraftSnapshot> | null;
    if (!draft?.values || !draft.savedAt) return null;
    return {
      values: draft.values,
      savedAt: draft.savedAt,
      media: draft.media ?? emptyMedia(),
      newRecipeId: draft.newRecipeId ?? null,
      baseUpdatedAt: draft.baseUpdatedAt ?? null,
    };
  } catch {
    return null;
  }
}

// Each open editor saves under its own key, "<base>:<session>", so it never
// writes over a draft someone hasn't answered yet. Drafts saved before that
// are under the base key itself.
export function listDrafts(
  baseKey: string,
  ownKey: string | null,
): StoredRecipeDraft[] {
  try {
    const keys = Array.from({ length: window.localStorage.length }, (_, i) =>
      window.localStorage.key(i),
    );
    return keys
      .flatMap((storageKey): StoredRecipeDraft[] => {
        if (!storageKey || storageKey === ownKey) return [];
        if (storageKey !== baseKey && !storageKey.startsWith(`${baseKey}:`)) {
          return [];
        }
        const snapshot = parseDraft(window.localStorage.getItem(storageKey));
        return snapshot ? [{ storageKey, snapshot }] : [];
      })
      .sort((a, b) => b.snapshot.savedAt.localeCompare(a.snapshot.savedAt));
  } catch {
    return [];
  }
}

export function removeDraft(storageKey: string) {
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    return;
  }
}

export function writeDraft(
  baseKey: string,
  storageKey: string,
  snapshot: RecipeDraftSnapshot,
): boolean {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(snapshot));
  } catch {
    return false;
  }
  for (const old of listDrafts(baseKey, storageKey).slice(MAX_DRAFTS - 1)) {
    removeDraft(old.storageKey);
  }
  return true;
}

// Whether the recipe has been saved since this draft was started.
export function isDraftOutdated(
  draft: RecipeDraftSnapshot,
  recipeUpdatedAt: Date | null,
): boolean {
  if (!recipeUpdatedAt) return false;
  return draft.baseUpdatedAt
    ? new Date(draft.baseUpdatedAt).getTime() !== recipeUpdatedAt.getTime()
    : new Date(draft.savedAt).getTime() < recipeUpdatedAt.getTime();
}
