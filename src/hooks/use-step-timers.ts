"use client";

import { useCallback, useEffect, useState } from "react";
import { useAlarm } from "@/hooks/use-alarm";
import type { StepTimer } from "@/lib/types/recipe-types";

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${minutes}:${pad(seconds)}`;
}

export function useStepTimers() {
  const [timers, setTimers] = useState<StepTimer[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const running = timers.filter((timer) => timer.endsAt > now);
  const ended = timers.filter((timer) => timer.endsAt <= now);
  const unlockSound = useAlarm(ended.length);

  useEffect(() => {
    if (timers.length === 0) return;
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [timers.length]);

  const start = useCallback(
    (stepId: string, label: string, minutes: number) => {
      const startedAt = Date.now();
      unlockSound();
      setNow(startedAt);
      setTimers((current) => [
        ...current.filter((timer) => timer.stepId !== stepId),
        { stepId, label, endsAt: startedAt + minutes * 60_000 },
      ]);
    },
    [unlockSound],
  );

  const remove = useCallback((stepId: string) => {
    setTimers((current) => current.filter((timer) => timer.stepId !== stepId));
  }, []);

  const replace = useCallback((next: StepTimer[]) => {
    setNow(Date.now());
    setTimers(next);
  }, []);

  return { timers, running, ended, now, start, remove, replace };
}
