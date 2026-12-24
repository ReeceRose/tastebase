"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CookFinish, CookFinishChange } from "@/lib/types/cook-types";
import {
  clearCookFinish,
  readCookFinish,
  saveCookFinish,
} from "@/lib/utils/cook-finish";

// A cook that's been recorded and what's typed about it, kept for the tab so a
// reload comes back to the finish screen instead of starting another cook.
export function useCookFinish(recipeId: string) {
  const [finish, setFinish] = useState<CookFinish | null>(null);
  const latest = useRef<CookFinish | null>(null);

  useEffect(() => {
    const saved = readCookFinish(recipeId);
    if (!saved) return;
    latest.current = saved;
    setFinish(saved);
  }, [recipeId]);

  const begin = useCallback(
    (next: CookFinish) => {
      latest.current = next;
      saveCookFinish(recipeId, next);
      setFinish(next);
    },
    [recipeId],
  );

  const change = useCallback(
    (update: (current: CookFinish) => CookFinishChange) => {
      if (!latest.current) return;
      begin({
        ...latest.current,
        ...update(latest.current),
        savedAt: Date.now(),
      });
    },
    [begin],
  );

  // The screen stays up until the next page arrives, so only storage is cleared
  const forget = useCallback(() => {
    latest.current = null;
    clearCookFinish(recipeId);
  }, [recipeId]);

  return { finish, begin, change, forget };
}
