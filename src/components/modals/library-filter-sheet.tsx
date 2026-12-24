"use client";

import { SlidersHorizontal } from "lucide-react";
import { type ReactNode, useId } from "react";
import { LibraryFilterField } from "@/components/forms/library-filter-select";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ButtonVariant } from "@/lib/types";
import type { LibraryFilterSelect } from "@/lib/types/library-types";
import type { LibraryFilterUpdate } from "@/lib/types/recipe-types";
import { cn } from "@/lib/utils";

interface LibraryFilterSheetProps {
  selects: LibraryFilterSelect[];
  count: number;
  onChange: (change: LibraryFilterUpdate) => void;
  onClear: () => void;
  showLabel: ReactNode;
}

export function LibraryFilterSheet({
  selects,
  count,
  onChange,
  onClear,
  showLabel,
}: LibraryFilterSheetProps) {
  const fieldId = useId();

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Chip
          className={cn(
            "min-h-11 md:hidden",
            count > 0 &&
              "bg-primary text-primary-foreground hover:bg-primary/90",
          )}
        >
          <SlidersHorizontal aria-hidden />
          {count > 0 ? `Filters · ${count}` : "Filters"}
        </Chip>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="max-h-[85dvh] gap-0 rounded-t-tile border-t-0"
      >
        <div className="px-5 pt-5 pb-3">
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription className="sr-only">
            The recipes update as you choose.
          </SheetDescription>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-2">
          {selects.map((filter) => (
            <div key={filter.kind} className="space-y-1.5">
              <Label htmlFor={`${fieldId}-${filter.kind}`}>
                {filter.label}
              </Label>
              <LibraryFilterField
                id={`${fieldId}-${filter.kind}`}
                filter={filter}
                onChange={onChange}
              />
            </div>
          ))}
        </div>
        <div className="flex gap-3 px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {count > 0 && (
            <Button
              type="button"
              size="lg"
              variant={ButtonVariant.OUTLINE}
              onClick={onClear}
            >
              Clear
            </Button>
          )}
          <SheetClose asChild>
            <Button type="button" size="lg" className="flex-1">
              <span aria-live="polite">{showLabel}</span>
            </Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
}
