"use client";

import { nanoid } from "nanoid";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  listDrafts,
  removeDraft,
  writeDraft,
} from "@/lib/recipes/recipe-drafts";
import type {
  RecipeDraftContent,
  RecipeDraftSnapshot,
  StoredRecipeDraft,
} from "@/lib/types/recipe-types";

const SAVE_DELAY_MS = 1500;

interface RestoredDraft {
  snapshot: RecipeDraftSnapshot;
  // Whether what was open has been kept as another draft.
  keptCurrent: boolean;
}

function snapshotOf(serialized: string, savedAt: Date): RecipeDraftSnapshot {
  const content = JSON.parse(serialized) as RecipeDraftContent;
  return { ...content, savedAt: savedAt.toISOString() };
}

export function useRecipeDraft(
  key: string,
  content: RecipeDraftContent,
  enabled: boolean,
) {
  const [ownKey] = useState(() => `${key}:${nanoid(8)}`);
  const [drafts, setDrafts] = useState<StoredRecipeDraft[]>([]);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const serialized = JSON.stringify(content);
  const latest = useRef({ serialized, enabled });
  // Set once the work is saved for real, until the next unsaved change.
  const cleared = useRef(false);

  useEffect(() => {
    latest.current = { serialized, enabled };
  });

  useEffect(() => {
    setDrafts(listDrafts(key, ownKey));
  }, [key, ownKey]);

  const flush = useCallback((): boolean => {
    if (!latest.current.enabled || cleared.current) return false;
    const savedAt = new Date();
    const written = writeDraft(
      key,
      ownKey,
      snapshotOf(latest.current.serialized, savedAt),
    );
    if (written) setLastSavedAt(savedAt);
    return written;
  }, [key, ownKey]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: each change to the content restarts the timer
  useEffect(() => {
    if (!enabled) {
      cleared.current = false;
      removeDraft(ownKey);
      setLastSavedAt(null);
      return;
    }
    const timer = window.setTimeout(flush, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [serialized, enabled, ownKey, flush]);

  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  const clear = useCallback(() => {
    cleared.current = true;
    removeDraft(ownKey);
    setLastSavedAt(null);
  }, [ownKey]);

  const discard = useCallback(() => {
    if (drafts[0]) removeDraft(drafts[0].storageKey);
    setDrafts(listDrafts(key, ownKey));
  }, [drafts, key, ownKey]);

  const restore = useCallback((): RestoredDraft | null => {
    const [target] = drafts;
    if (!target) return null;
    const now = new Date();
    const keptCurrent =
      latest.current.enabled &&
      writeDraft(
        key,
        `${key}:${nanoid(8)}`,
        snapshotOf(latest.current.serialized, now),
      );
    if (writeDraft(key, ownKey, target.snapshot)) {
      removeDraft(target.storageKey);
    }
    setDrafts(listDrafts(key, ownKey));
    return { snapshot: target.snapshot, keptCurrent };
  }, [drafts, key, ownKey]);

  return {
    savedDraft: drafts[0]?.snapshot ?? null,
    lastSavedAt,
    flush,
    clear,
    discard,
    restore,
  };
}
