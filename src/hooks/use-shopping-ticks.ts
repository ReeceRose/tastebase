"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ShoppingTick } from "@/lib/types/shopping-list-types";
import {
  dropExpiredShoppingTicks,
  keepListedTicks,
  readShoppingTicks,
  saveShoppingTicks,
  shoppingTicksKey,
  toggleShoppingTick,
} from "@/lib/utils/shopping-ticks";

// What's in the basket, kept on this device. Storage is read after mounting,
// so the first render matches the server's.
export function useShoppingTicks(listId: string, needs: Map<string, string>) {
  const [ticks, setTicks] = useState<ShoppingTick[]>([]);
  const [isSaving, setIsSaving] = useState(true);
  const latest = useRef(ticks);
  const listed = useRef(needs);

  useEffect(() => {
    listed.current = needs;
  }, [needs]);

  const show = useCallback((next: ShoppingTick[]) => {
    latest.current = next;
    setTicks(next);
  }, []);

  const save = useCallback(
    (next: ShoppingTick[]) => {
      show(next);
      setIsSaving(saveShoppingTicks(listId, next));
    },
    [listId, show],
  );

  useEffect(() => {
    dropExpiredShoppingTicks();
    show(keepListedTicks(readShoppingTicks(listId), listed.current));

    const onStorage = (event: StorageEvent) => {
      if (event.key === shoppingTicksKey(listId)) {
        show(readShoppingTicks(listId));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [listId, show]);

  const toggle = (tapped: ShoppingTick) =>
    save(
      toggleShoppingTick(
        keepListedTicks(latest.current, listed.current),
        tapped,
      ),
    );

  return {
    ticks,
    isSaving,
    toggle,
    untickAll: () => save([]),
    // Clears what's stored but not what's on screen, for leaving the page
    forget: () => saveShoppingTicks(listId, []),
  };
}
