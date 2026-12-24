"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { JournalEntryCard } from "@/components/cards/journal-entry-card";
import { NoteBubble } from "@/components/cards/note-bubble";
import { RecipeHistorySummary } from "@/components/cards/recipe-history-summary";
import { NoteComposer } from "@/components/forms/note-composer";
import { AddYoursMenu } from "@/components/modals/add-yours-menu";
import { DeleteNoteDialog } from "@/components/modals/delete-note-dialog";
import { JournalEntryDialogs } from "@/components/modals/journal-entry-dialogs";
import { ShowMoreLink } from "@/components/navigation/show-more-link";
import { LoadError } from "@/components/ui/load-error";
import { usePinNote } from "@/hooks/use-pin-note";
import { HouseFeedKind, RecipeSectionId } from "@/lib/types";
import type { HouseFeed, HouseFeedItem } from "@/lib/types/house-feed-types";
import type { RecipeHistory } from "@/lib/types/journal-lookback-types";
import type { JournalEntry } from "@/lib/types/journal-types";
import type { LinkedRecipe, RecipeCookSummary } from "@/lib/types/recipe-types";
import { houseCookLine, houseFeedPageHref } from "@/lib/utils/house-feed";
import { localDay } from "@/lib/utils/journal";

interface RecipeHouseFeedProps {
  recipe: LinkedRecipe;
  feed: HouseFeed;
  cooks: RecipeCookSummary;
  history: RecipeHistory;
  currentUserId: string;
  canPin: boolean;
  openComposer: boolean;
}

export function RecipeHouseFeed({
  recipe,
  feed,
  cooks,
  history,
  currentUserId,
  canPin,
  openComposer,
}: RecipeHouseFeedProps) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const togglePin = usePinNote();
  const today = localDay();
  const [addingNote, setAddingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [deletingEntryId, setDeletingEntryId] = useState<string | null>(null);
  const cookLine = houseCookLine(cooks);
  const onlyYouCooked = history.count === cooks.count;

  const renderItem = (item: HouseFeedItem) => {
    if (item.kind === HouseFeedKind.ENTRY) {
      const { entry } = item;
      return (
        <JournalEntryCard
          entry={entry}
          today={today}
          isOwn={entry.userId === currentUserId}
          showAuthor
          showRecipe={false}
          onEdit={() => setEditingEntry(entry)}
          onDelete={() => setDeletingEntryId(entry.id)}
        />
      );
    }
    const { note } = item;
    if (editingNoteId === note.id) {
      return (
        <NoteComposer
          recipeId={recipe.id}
          note={note}
          onDone={() => setEditingNoteId(null)}
        />
      );
    }
    const own = note.userId === currentUserId;
    return (
      <NoteBubble
        note={note}
        isOwn={own}
        says={false}
        onEdit={
          own
            ? () => {
                setAddingNote(false);
                setEditingNoteId(note.id);
              }
            : null
        }
        onDelete={own ? () => setDeletingNoteId(note.id) : null}
        onTogglePin={canPin && !note.isPrivate ? () => togglePin(note) : null}
      />
    );
  };

  return (
    <section aria-labelledby={RecipeSectionId.HOUSE} className="space-y-3">
      <div className="flex items-center justify-between gap-3 px-1">
        <div>
          <h2 id={RecipeSectionId.HOUSE} className="text-heading">
            From the house
          </h2>
          {cookLine && !onlyYouCooked && (
            <p className="mt-1 text-meta text-muted-foreground">{cookLine}</p>
          )}
        </div>
        <AddYoursMenu
          recipe={recipe}
          initiallyLogging={openComposer}
          onAddNote={() => {
            setEditingNoteId(null);
            setAddingNote(true);
          }}
        />
      </div>

      {addingNote && (
        <NoteComposer
          recipeId={recipe.id}
          onDone={() => setAddingNote(false)}
        />
      )}
      <RecipeHistorySummary history={history} />
      {feed.error && (
        <div className="px-1">
          <LoadError message={feed.error} />
        </div>
      )}
      {!feed.error && feed.items.length === 0 && !addingNote && (
        <p className="px-1 text-muted-foreground">
          Nothing here yet. Once you've made it, say what worked and what you
          changed.
        </p>
      )}
      {feed.items.length > 0 && (
        <ol className="space-y-4">
          {feed.items.map((item) => (
            <li
              key={
                item.kind === HouseFeedKind.ENTRY
                  ? `entry-${item.entry.id}`
                  : `note-${item.note.id}`
              }
            >
              {renderItem(item)}
            </li>
          ))}
        </ol>
      )}
      {feed.hasMore && (
        <ShowMoreLink
          href={houseFeedPageHref(pathname, query, feed.page + 1)}
          label="Show older"
        />
      )}

      <JournalEntryDialogs
        editing={editingEntry}
        deletingId={deletingEntryId}
        onEditingDone={() => setEditingEntry(null)}
        onDeletingDone={() => setDeletingEntryId(null)}
      />
      <DeleteNoteDialog
        noteId={deletingNoteId}
        onDone={() => setDeletingNoteId(null)}
      />
    </section>
  );
}
