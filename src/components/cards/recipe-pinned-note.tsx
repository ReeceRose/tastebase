"use client";

import { NoteBubble } from "@/components/cards/note-bubble";
import { usePinNote } from "@/hooks/use-pin-note";
import type { RecipeNoteWithAuthor } from "@/lib/types/recipe-types";

interface RecipePinnedNoteProps {
  note: RecipeNoteWithAuthor;
  currentUserId: string;
  canPin: boolean;
}

export function RecipePinnedNote({
  note,
  currentUserId,
  canPin,
}: RecipePinnedNoteProps) {
  const togglePin = usePinNote();

  return (
    <section aria-label="Pinned note" className="max-w-3xl">
      <NoteBubble
        note={note}
        isOwn={note.userId === currentUserId}
        says
        onEdit={null}
        onDelete={null}
        onTogglePin={canPin ? () => togglePin(note) : null}
      />
    </section>
  );
}
