"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { setRecipeNotePinned } from "@/lib/server-actions/recipe-note-actions";
import type { RecipeNote } from "@/lib/types/recipe-types";

export function usePinNote(): (note: RecipeNote) => void {
  const router = useRouter();
  const [isPinning, startPinning] = useTransition();

  return (note) => {
    if (isPinning) return;
    const pinned = !note.isPinned;
    startPinning(async () => {
      const result = await setRecipeNotePinned(note.id, pinned).catch(
        () => null,
      );
      if (!result?.success) {
        toast.error(result?.error ?? "That note didn't change. Try again.");
        return;
      }
      toast.success(
        pinned ? "Pinned to the top of the recipe" : "Note unpinned",
      );
      router.refresh();
    });
  };
}
