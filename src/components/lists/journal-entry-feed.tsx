"use client";

import { useState } from "react";
import { JournalEntryCard } from "@/components/cards/journal-entry-card";
import { JournalEntryDialogs } from "@/components/modals/journal-entry-dialogs";
import { JournalEntryKind } from "@/lib/types";
import type { JournalEntry, JournalGroup } from "@/lib/types/journal-types";
import { cn } from "@/lib/utils";
import { localDay } from "@/lib/utils/journal";
import { resolveSwatch, swatchClasses } from "@/lib/utils/swatches";

interface JournalEntryFeedProps {
  groups: JournalGroup[];
  currentUserId: string;
  showAuthor: boolean;
  showRecipe: boolean;
  timeline: boolean;
}

function markerClass(entry: JournalEntry): string {
  const first = entry.recipes.find((recipe) => recipe.recipeId);
  if (entry.kind !== JournalEntryKind.COOKED || !first?.recipeId) {
    return "bg-background ring-2 ring-foreground/40";
  }
  return swatchClasses(resolveSwatch(first.recipeId, first.swatch)).bg;
}

export function JournalEntryFeed({
  groups,
  currentUserId,
  showAuthor,
  showRecipe,
  timeline,
}: JournalEntryFeedProps) {
  const today = localDay();
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  return (
    <>
      <div className="space-y-8">
        {groups.map((group) => (
          <section
            key={group.key}
            id={`journal-${group.key}`}
            className="scroll-mt-24 space-y-3"
          >
            {group.label && (
              <h2 className="text-heading" suppressHydrationWarning>
                {group.label}
              </h2>
            )}
            <ol
              className={cn(
                "space-y-4",
                timeline && "ml-1.5 border-l-2 border-border pl-6",
              )}
            >
              {group.entries.map((entry) => (
                <li key={entry.id} className="relative">
                  {timeline && (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-6 -left-[33px] size-3.5 rounded-full",
                        markerClass(entry),
                      )}
                    />
                  )}
                  <JournalEntryCard
                    entry={entry}
                    today={today}
                    isOwn={entry.userId === currentUserId}
                    showAuthor={showAuthor}
                    showRecipe={showRecipe}
                    onEdit={() => setEditing(entry)}
                    onDelete={() => setDeletingId(entry.id)}
                  />
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      <JournalEntryDialogs
        editing={editing}
        deletingId={deletingId}
        onEditingDone={() => setEditing(null)}
        onDeletingDone={() => setDeletingId(null)}
      />
    </>
  );
}
