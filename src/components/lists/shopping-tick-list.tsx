import { Check } from "lucide-react";
import type { TickableRow } from "@/lib/types/shopping-list-types";
import { cn } from "@/lib/utils";
import { shoppingPartLines } from "@/lib/utils/shopping-list";
import { outdatedTickNote } from "@/lib/utils/shopping-ticks";

interface ShoppingTickListProps {
  items: TickableRow[];
  bought: boolean;
  onToggle: (item: TickableRow) => void;
}

export function ShoppingTickList({
  items,
  bought,
  onToggle,
}: ShoppingTickListProps) {
  return (
    <ul className="divide-y-2 divide-background overflow-hidden rounded-tile bg-card">
      {items.map((item) => {
        const { row, outdated } = item;
        const lines = bought ? [] : shoppingPartLines(row);
        return (
          <li key={row.key}>
            <label className="relative flex min-h-14 cursor-pointer touch-manipulation items-start gap-3 rounded-control px-4 py-3.5 transition-colors duration-150 select-none active:bg-muted has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring has-[input:focus-visible]:ring-inset">
              <input
                type="checkbox"
                checked={bought}
                onChange={() => onToggle(item)}
                data-row={row.key}
                className="sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-sm border-2 transition-colors duration-150",
                  bought
                    ? "border-swatch-herb bg-swatch-herb text-swatch-herb-fg"
                    : "border-foreground",
                )}
              >
                {bought && <Check className="size-4.5" strokeWidth={3} />}
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "flex items-baseline justify-between gap-3 text-lead font-semibold",
                    bought && "text-muted-foreground line-through decoration-2",
                  )}
                >
                  <span className="min-w-0 wrap-break-word">{row.label}</span>
                  {row.total && (
                    <span className="max-w-1/2 shrink-0 text-right tabular-nums">
                      {row.total}
                    </span>
                  )}
                </span>
                {outdated && (
                  <span className="mt-1 block w-fit rounded-sm bg-accent px-2 py-0.5 text-meta text-accent-foreground">
                    {outdatedTickNote(outdated, row.total)}
                  </span>
                )}
                {lines.map((line, index) => (
                  <span
                    key={row.parts[index].id}
                    className="mt-0.5 block text-meta wrap-break-word text-muted-foreground"
                  >
                    {line}
                  </span>
                ))}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}
