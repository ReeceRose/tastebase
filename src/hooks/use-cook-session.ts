"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useStepTimers } from "@/hooks/use-step-timers";
import { readCookSession, saveCookSession } from "@/lib/utils/cook-session";

const SETTLE_MS = 700;

// The step and timers, kept for the tab so a reload picks up where it left off.
// Storage is read after mounting, so the first render matches the server's.
export function useCookSession(recipeId: string, stepCount: number) {
  const { timers, running, ended, now, start, remove, replace } =
    useStepTimers();
  const [index, setIndex] = useState(0);
  const [resumed, setResumed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const finished = useRef(false);
  const movedAt = useRef(0);

  useEffect(() => {
    const saved = readCookSession(recipeId, stepCount);
    if (saved) {
      setIndex(saved.step);
      setResumed(saved.step > 0);
      replace(saved.timers);
    }
    setLoaded(true);
  }, [recipeId, stepCount, replace]);

  useEffect(() => {
    if (!loaded || finished.current) return;
    saveCookSession(recipeId, { step: index, timers, savedAt: Date.now() });
  }, [loaded, recipeId, index, timers]);

  const goTo = useCallback(
    (next: number) => {
      movedAt.current = Date.now();
      setResumed(false);
      setIndex(Math.min(Math.max(next, 0), Math.max(stepCount - 1, 0)));
    },
    [stepCount],
  );

  const go = useCallback(
    (delta: number) => {
      movedAt.current = Date.now();
      setResumed(false);
      setIndex((current) =>
        Math.min(Math.max(current + delta, 0), Math.max(stepCount - 1, 0)),
      );
    },
    [stepCount],
  );

  const clear = () => {
    finished.current = true;
    saveCookSession(recipeId, { step: 0, timers: [], savedAt: Date.now() });
    replace([]);
  };

  return {
    index,
    resumed,
    running,
    ended,
    now,
    go,
    goTo,
    startTimer: start,
    removeTimer: remove,
    dismissEnded: () => replace(running),
    // True just after a step change, when a second tap was meant for the
    // button that was there before.
    justMoved: () => Date.now() - movedAt.current < SETTLE_MS,
    clear,
  };
}
