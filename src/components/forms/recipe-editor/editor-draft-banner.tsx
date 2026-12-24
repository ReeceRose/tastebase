"use client";

import { Button } from "@/components/ui/button";
import { ButtonVariant } from "@/lib/types";
import type { RecipeDraftSnapshot } from "@/lib/types/recipe-types";
import { formatRelativeDay } from "@/lib/utils/time-formatting";

interface EditorDraftBannerProps {
  draft: RecipeDraftSnapshot;
  outdated: boolean;
  onRestore: () => void;
  onDiscard: () => void;
}

function draftTime(savedAt: string): string {
  const date = new Date(savedAt);
  const day = formatRelativeDay(date);
  const time = date.toLocaleTimeString("en-CA", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${/^(Today|Yesterday)$/.test(day) ? day.toLowerCase() : day} at ${time}`;
}

export function EditorDraftBanner({
  draft,
  outdated,
  onRestore,
  onDiscard,
}: EditorDraftBannerProps) {
  const title = draft.values.title?.trim();

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-control bg-card px-4 py-3">
      <div className="min-w-0 flex-1 basis-64">
        <p>
          You have an unsaved draft{title ? ` of ${title}` : ""} from{" "}
          {draftTime(draft.savedAt)}.
        </p>
        {outdated && (
          <p className="font-semibold">
            The recipe has been saved since then. Restoring this draft and
            saving it replaces those newer changes.
          </p>
        )}
      </div>
      <Button type="button" size="sm" onClick={onRestore}>
        {outdated ? "Restore anyway" : "Restore draft"}
      </Button>
      <Button
        type="button"
        size="sm"
        variant={ButtonVariant.GHOST}
        onClick={onDiscard}
      >
        Discard
      </Button>
    </div>
  );
}
