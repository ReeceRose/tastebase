"use client";

import { X } from "lucide-react";
import { type MouseEvent, useRef } from "react";
import { Chip } from "@/components/ui/chip";
import type { ActiveLibraryFilter } from "@/lib/types/library-types";
import type { LibraryFilterUpdate } from "@/lib/types/recipe-types";

interface ActiveFilterChipsProps {
  active: ActiveLibraryFilter[];
  onRemove: (removal: LibraryFilterUpdate) => void;
  onClear: () => void;
  onEmptied: () => void;
}

export function ActiveFilterChips({
  active,
  onRemove,
  onClear,
  onEmptied,
}: ActiveFilterChipsProps) {
  const listRef = useRef<HTMLUListElement>(null);

  if (active.length === 0) return null;

  const remove = (
    event: MouseEvent<HTMLButtonElement>,
    removal: LibraryFilterUpdate,
  ) => {
    const chips = [...(listRef.current?.querySelectorAll("button") ?? [])];
    const index = chips.indexOf(event.currentTarget);
    const neighbour = chips[index + 1] ?? chips[index - 1];
    if (neighbour) neighbour.focus({ preventScroll: true });
    else onEmptied();
    onRemove(removal);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ul
        ref={listRef}
        aria-label="Active filters"
        className="flex max-w-full flex-wrap gap-2"
      >
        {active.map((filter) => (
          <li key={filter.key} className="max-w-full">
            <Chip
              aria-label={filter.removeLabel}
              onClick={(event) => remove(event, filter.removal)}
              className="min-h-11 max-w-full border-transparent bg-foreground/10 hover:bg-foreground/15 md:min-h-9"
            >
              <span className="truncate">{filter.label}</span>
              <X aria-hidden />
            </Chip>
          </li>
        ))}
      </ul>
      <button
        type="button"
        aria-label="Clear filters"
        onClick={() => {
          onEmptied();
          onClear();
        }}
        className="min-h-11 rounded-sm px-1 text-sm font-semibold underline decoration-2 underline-offset-4 outline-none hover:decoration-accent focus-visible:ring-[3px] focus-visible:ring-ring md:min-h-9"
      >
        Clear
      </button>
    </div>
  );
}
