"use client";

import { CookingPot, Plus, StickyNote } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { JournalEntryDialog } from "@/components/modals/journal-entry-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ButtonVariant, JournalEntryKind } from "@/lib/types";
import type { LinkedRecipe } from "@/lib/types/recipe-types";
import { withoutLogParam } from "@/lib/utils/house-feed";

interface AddYoursMenuProps {
  recipe: LinkedRecipe;
  initiallyLogging: boolean;
  onAddNote: () => void;
}

export function AddYoursMenu({
  recipe,
  initiallyLogging,
  onAddNote,
}: AddYoursMenuProps) {
  const router = useRouter();
  const [logging, setLogging] = useState(initiallyLogging);
  const openWhenClosed = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (initiallyLogging) setLogging(true);
  }, [initiallyLogging]);

  const changeLogging = (open: boolean) => {
    setLogging(open);
    if (open || !initiallyLogging) return;
    const { pathname, search } = window.location;
    router.replace(withoutLogParam(pathname, search), { scroll: false });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant={ButtonVariant.OUTLINE} size="sm">
            <Plus />
            Add yours
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-72"
          onCloseAutoFocus={(event) => {
            const open = openWhenClosed.current;
            if (!open) return;
            openWhenClosed.current = null;
            event.preventDefault();
            open();
          }}
        >
          <DropdownMenuItem
            className="items-start py-2.5"
            onSelect={() => {
              openWhenClosed.current = () => setLogging(true);
            }}
          >
            <CookingPot className="mt-0.5" />
            <span>
              <span className="block font-extrabold">I made it</span>
              <span className="block text-muted-foreground">
                Log the day, with photos and how it went
              </span>
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="items-start py-2.5"
            onSelect={() => {
              openWhenClosed.current = onAddNote;
            }}
          >
            <StickyNote className="mt-0.5" />
            <span>
              <span className="block font-extrabold">Just a note</span>
              <span className="block text-muted-foreground">
                A tip or a change for next time
              </span>
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <JournalEntryDialog
        open={logging}
        onOpenChange={changeLogging}
        entry={null}
        presetRecipe={recipe}
        defaultKind={JournalEntryKind.COOKED}
      />
    </>
  );
}
