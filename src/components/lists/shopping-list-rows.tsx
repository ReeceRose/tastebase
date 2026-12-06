"use client";

import { Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ButtonVariant } from "@/lib/types";
import type {
  ShoppingPart,
  ShoppingRow,
} from "@/lib/types/shopping-list-types";
import { cn } from "@/lib/utils";

interface ShoppingListRowsProps {
  rows: ShoppingRow[];
  selected: string[];
  editable: boolean;
  onToggle: (key: string) => void;
  onSeparate: (key: string) => void;
}

function partText(part: ShoppingPart): string {
  const line = [part.quantity, part.name].filter(Boolean).join(" ");
  const text = part.dishTitle ? `${part.dishTitle}: ${line}` : line;
  return `${text}${part.isOptional ? " (optional)" : ""}`;
}

// One line straight from the recipe would only repeat the row
function showParts(row: ShoppingRow): boolean {
  return row.parts.length > 1 || Boolean(row.parts[0]?.dishTitle);
}

export function ShoppingListRows({
  rows,
  selected,
  editable,
  onToggle,
  onSeparate,
}: ShoppingListRowsProps) {
  return (
    <ul className="divide-y-2 divide-border">
      {rows.map((row) => {
        const isSelected = selected.includes(row.key);
        return (
          <li
            key={row.key}
            className={cn("flex gap-3 px-1 py-3", isSelected && "bg-muted")}
          >
            {editable && (
              <Checkbox
                checked={isSelected}
                onCheckedChange={() => onToggle(row.key)}
                aria-label={`Select ${row.label}`}
                className="mt-0.5"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-body font-semibold wrap-break-word">
                  {row.label}
                </span>
                {row.total && (
                  <span className="shrink-0 text-right text-body font-semibold tabular-nums">
                    {row.total}
                  </span>
                )}
              </div>
              {showParts(row) && (
                <ul className="mt-1 space-y-0.5 text-meta text-muted-foreground">
                  {row.parts.map((part) => (
                    <li key={part.id} className="wrap-break-word">
                      {partText(part)}
                    </li>
                  ))}
                </ul>
              )}
              {editable && row.mergedKeys.length > 0 && (
                <Button
                  variant={ButtonVariant.GHOST}
                  size="sm"
                  className="mt-1 -ml-3"
                  onClick={() => onSeparate(row.key)}
                >
                  <Undo2 className="size-4" />
                  Separate
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
