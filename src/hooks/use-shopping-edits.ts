"use client";

import { useState } from "react";
import { toast } from "sonner";
import { saveShoppingListEdits } from "@/lib/server-actions/menu-shopping-actions";
import type { ShoppingListEdits } from "@/lib/types/shopping-list-types";

// The owner's changes to a menu's list, put back if they don't save
export function useShoppingEdits(menuId: string, initial: ShoppingListEdits) {
  const [edits, setEdits] = useState(initial);

  const apply = (next: ShoppingListEdits) => {
    const previous = edits;
    setEdits(next);
    saveShoppingListEdits(menuId, next)
      .then((result) => {
        if (result.success) return;
        toast.error(result.error);
        setEdits(previous);
      })
      .catch(() => {
        toast.error("That change didn't save");
        setEdits(previous);
      });
  };

  return { edits, apply };
}
