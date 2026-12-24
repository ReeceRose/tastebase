"use client";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ButtonVariant } from "@/lib/types";

interface RecipeConflictDialogProps {
  open: boolean;
  afterLostSave: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenLatest: () => void;
  onSaveAnyway: () => void;
}

export function RecipeConflictDialog({
  open,
  afterLostSave,
  onOpenChange,
  onOpenLatest,
  onSaveAnyway,
}: RecipeConflictDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>There&apos;s a newer version</AlertDialogTitle>
          <AlertDialogDescription>
            {afterLostSave
              ? "Your last save may have gone through before the connection dropped, or the recipe was changed somewhere else."
              : "This recipe was saved somewhere else after you opened it."}{" "}
            Opening the latest version keeps your edits as a draft on this
            device. Saving yours replaces the newer version.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep editing</AlertDialogCancel>
          <Button
            type="button"
            variant={ButtonVariant.OUTLINE}
            onClick={onSaveAnyway}
          >
            Save mine anyway
          </Button>
          <Button type="button" onClick={onOpenLatest}>
            Open the latest
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
