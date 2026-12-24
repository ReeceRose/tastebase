"use client";

import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCountdown } from "@/hooks/use-step-timers";
import type { StepTimer } from "@/lib/types/recipe-types";
import { formatTotalTime } from "@/lib/utils/time-formatting";

interface EndedTimersProps {
  timers: StepTimer[];
  now: number;
  onDismiss: (stepId: string) => void;
}

function endedAgo(timer: StepTimer, now: number): string | null {
  const minutes = Math.floor((now - timer.endsAt) / 60_000);
  return minutes > 0 ? `${formatTotalTime(minutes)} ago` : null;
}

export function EndedTimers({ timers, now, onDismiss }: EndedTimersProps) {
  if (timers.length === 0) return null;
  return (
    <ul aria-label="Finished timers" className="space-y-2">
      {timers.map((timer) => {
        const ago = endedAgo(timer, now);
        return (
          <li
            key={timer.stepId}
            className="flex items-center gap-3 rounded-tile bg-accent py-2.5 pr-2.5 pl-4 text-accent-foreground"
          >
            <BellRing aria-hidden className="size-5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p role="alert" className="text-lead font-extrabold">
                Time's up: {timer.label}
              </p>
              {ago && <p className="text-meta">Ended {ago}</p>}
            </div>
            <Button
              onClick={() => onDismiss(timer.stepId)}
              aria-label={`Dismiss timer for ${timer.label}`}
            >
              Dismiss
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

interface RunningTimersProps {
  timers: StepTimer[];
  now: number;
}

export function RunningTimers({ timers, now }: RunningTimersProps) {
  if (timers.length === 0) return null;
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {timers.map((timer) => (
        <span
          key={timer.stepId}
          className="rounded-full bg-accent px-3 py-1 text-meta text-accent-foreground tabular"
        >
          {timer.label}: {formatCountdown(timer.endsAt - now)}
        </span>
      ))}
    </div>
  );
}
