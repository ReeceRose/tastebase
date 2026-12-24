"use client";

import { Combine, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { ShoppingListRows } from "@/components/lists/shopping-list-rows";
import { Button } from "@/components/ui/button";
import { ButtonVariant } from "@/lib/types";
import type {
  ShoppingList,
  ShoppingListEdits,
} from "@/lib/types/shopping-list-types";
import {
  combineShoppingRows,
  removeShoppingRows,
  restoreShoppingRow,
  separateShoppingRow,
} from "@/lib/utils/shopping-list";

interface ShoppingListEditorProps {
  list: ShoppingList;
  edits: ShoppingListEdits;
  onApply: (edits: ShoppingListEdits) => void;
}

export function ShoppingListEditor({
  list,
  edits,
  onApply,
}: ShoppingListEditorProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const firstLabel = list.rows.find((row) => row.key === selected[0])?.label;

  const apply = (next: ShoppingListEdits) => {
    setSelected([]);
    onApply(next);
  };

  const toggle = (key: string) =>
    setSelected((current) =>
      current.includes(key)
        ? current.filter((value) => value !== key)
        : [...current, key],
    );

  return (
    <div className="space-y-4">
      <p className="text-meta text-muted-foreground">
        You're changing the list itself, for everyone who can see this menu.
        Select items to combine ones that are the same thing, or to remove what
        you already have.
      </p>
      {selected.length > 0 && (
        <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-control bg-muted p-2">
          <span className="px-2 text-meta font-semibold">
            {selected.length} selected
          </span>
          <Button
            disabled={selected.length < 2}
            onClick={() => apply(combineShoppingRows(edits, selected))}
            className="max-w-full"
          >
            <Combine className="size-4" />
            <span className="truncate">
              {selected.length < 2 ? "Combine" : `Combine into ${firstLabel}`}
            </span>
          </Button>
          <Button
            variant={ButtonVariant.SECONDARY}
            onClick={() => apply(removeShoppingRows(edits, selected))}
          >
            <Trash2 className="size-4" />
            Remove
          </Button>
          <Button variant={ButtonVariant.GHOST} onClick={() => setSelected([])}>
            Clear
          </Button>
        </div>
      )}
      <ShoppingListRows
        rows={list.rows}
        selected={selected}
        editable
        onToggle={toggle}
        onSeparate={(key) => apply(separateShoppingRow(edits, key))}
      />
      {list.removed.length > 0 && (
        <div className="space-y-2">
          <p className="text-meta font-semibold text-muted-foreground">
            Not on the list
          </p>
          <ul className="flex flex-wrap gap-2">
            {list.removed.map((row) => (
              <li key={row.key}>
                <Button
                  variant={ButtonVariant.OUTLINE}
                  onClick={() => apply(restoreShoppingRow(edits, row.key))}
                  aria-label={`Put ${row.label} back`}
                >
                  <Undo2 className="size-4" />
                  {row.label}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
