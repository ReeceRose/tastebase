"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { JournalEntryDialog } from "@/components/modals/journal-entry-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { deleteJournalEntry } from "@/lib/server-actions/journal-actions";
import { JournalEntryKind } from "@/lib/types";
import type { JournalEntry } from "@/lib/types/journal-types";

interface JournalEntryDialogsProps {
  editing: JournalEntry | null;
  deletingId: string | null;
  onEditingDone: () => void;
  onDeletingDone: () => void;
}

export function JournalEntryDialogs({
  editing,
  deletingId,
  onEditingDone,
  onDeletingDone,
}: JournalEntryDialogsProps) {
  const router = useRouter();
  const [isDeleting, startDeleting] = useTransition();

  const confirmDelete = () => {
    if (!deletingId) return;
    startDeleting(async () => {
      const result = await deleteJournalEntry(deletingId).catch(() => null);
      if (result?.success) {
        toast.success("Entry deleted");
        router.refresh();
      } else {
        toast.error(result?.error ?? "That entry didn't delete. Try again.");
      }
      onDeletingDone();
    });
  };

  return (
    <>
      <JournalEntryDialog
        open={editing !== null}
        onOpenChange={(open) => !open && onEditingDone()}
        entry={editing}
        presetRecipe={null}
        defaultKind={editing?.kind ?? JournalEntryKind.COOKED}
      />

      <AlertDialog
        open={deletingId !== null}
        onOpenChange={(open) => !open && onDeletingDone()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
            <AlertDialogDescription>
              Its photos go with it. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Keep it</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting…" : "Delete entry"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
