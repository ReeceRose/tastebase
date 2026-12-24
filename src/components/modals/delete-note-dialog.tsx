"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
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
import { deleteRecipeNote } from "@/lib/server-actions/recipe-note-actions";

interface DeleteNoteDialogProps {
  noteId: string | null;
  onDone: () => void;
}

export function DeleteNoteDialog({ noteId, onDone }: DeleteNoteDialogProps) {
  const router = useRouter();
  const [isDeleting, startDeleting] = useTransition();

  const confirmDelete = () => {
    if (!noteId) return;
    startDeleting(async () => {
      const result = await deleteRecipeNote(noteId).catch(() => null);
      if (result?.success) {
        toast.success("Note deleted");
        router.refresh();
      } else {
        toast.error(result?.error || "That note didn't delete. Try again.");
      }
      onDone();
    });
  };

  return (
    <AlertDialog
      open={noteId !== null}
      onOpenChange={(open) => !open && onDone()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this note?</AlertDialogTitle>
          <AlertDialogDescription>
            It will be gone for everyone in the house. This can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Keep it</AlertDialogCancel>
          <AlertDialogAction
            onClick={confirmDelete}
            disabled={isDeleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? "Deleting…" : "Delete note"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
