"use client";

import {
  Combine,
  Copy,
  ExternalLink,
  Printer,
  Trash2,
  Undo2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ShoppingListRows } from "@/components/lists/shopping-list-rows";
import { ShoppingListSkeleton } from "@/components/skeletons/shopping-list-skeleton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getMenuShoppingData,
  saveShoppingListEdits,
} from "@/lib/server-actions/menu-shopping-actions";
import { ButtonVariant, type MeasurementUnit } from "@/lib/types";
import type { MenuDetail } from "@/lib/types/menu-types";
import type {
  MenuShoppingData,
  ShoppingListEdits,
} from "@/lib/types/shopping-list-types";
import {
  defaultShoppingPdfChoices,
  menuPdfUrl,
} from "@/lib/utils/menu-pdf-url";
import {
  buildShoppingList,
  combineShoppingRows,
  removeShoppingRows,
  restoreShoppingRow,
  separateShoppingRow,
  shoppingListText,
} from "@/lib/utils/shopping-list";

interface MenuShoppingDialogProps {
  menu: MenuDetail;
  system: MeasurementUnit;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPrint: () => void;
}

export function MenuShoppingDialog({
  menu,
  system,
  open,
  onOpenChange,
  onPrint,
}: MenuShoppingDialogProps) {
  const [data, setData] = useState<MenuShoppingData | null>(null);
  const [failed, setFailed] = useState(false);
  const [edits, setEdits] = useState<ShoppingListEdits>(menu.shoppingEdits);
  const [selected, setSelected] = useState<string[]>([]);
  const editable = menu.isOwner;

  const load = useCallback(() => {
    setFailed(false);
    getMenuShoppingData(menu.slug)
      .then((result) => {
        if (result.success) setData(result.data);
        else setFailed(true);
      })
      .catch(() => setFailed(true));
  }, [menu.slug]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const list = useMemo(
    () => (data ? buildShoppingList(data.sources, edits, system) : null),
    [data, edits, system],
  );

  const apply = (next: ShoppingListEdits) => {
    const previous = edits;
    setEdits(next);
    setSelected([]);
    saveShoppingListEdits(menu.id, next)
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

  const toggle = (key: string) =>
    setSelected((current) =>
      current.includes(key)
        ? current.filter((value) => value !== key)
        : [...current, key],
    );

  const copy = () => {
    if (!list) return;
    navigator.clipboard
      .writeText(shoppingListText(menu.title, list))
      .then(() => toast.success("Shopping list copied"))
      .catch(() => toast.error("Couldn't copy the list"));
  };

  const firstLabel = list?.rows.find((row) => row.key === selected[0])?.label;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setSelected([]);
        onOpenChange(next);
      }}
    >
      <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Shopping list</DialogTitle>
          <DialogDescription>
            {editable
              ? "Everything the menu's recipes call for, added up for each dish's servings. Tick rows to combine ones that are the same thing, or remove what you already have."
              : "Everything the menu's recipes call for, added up for each dish's servings."}
          </DialogDescription>
        </DialogHeader>

        {editable && selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-control bg-muted p-2">
            <span className="px-2 text-meta font-semibold">
              {selected.length} selected
            </span>
            <Button
              size="sm"
              disabled={selected.length < 2}
              onClick={() => apply(combineShoppingRows(edits, selected))}
            >
              <Combine className="size-4" />
              {selected.length < 2 ? "Combine" : `Combine into ${firstLabel}`}
            </Button>
            <Button
              size="sm"
              variant={ButtonVariant.SECONDARY}
              onClick={() => apply(removeShoppingRows(edits, selected))}
            >
              <Trash2 className="size-4" />
              Remove
            </Button>
            <Button
              size="sm"
              variant={ButtonVariant.GHOST}
              onClick={() => setSelected([])}
            >
              Clear
            </Button>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {failed ? (
            <div className="space-y-3 py-6 text-center">
              <p className="text-body text-muted-foreground">
                The shopping list didn't load.
              </p>
              <Button variant={ButtonVariant.SECONDARY} onClick={load}>
                Try again
              </Button>
            </div>
          ) : !list || !data ? (
            <ShoppingListSkeleton />
          ) : list.rows.length === 0 && list.removed.length === 0 ? (
            <p className="py-6 text-center text-body text-muted-foreground">
              Nothing to buy yet. Add dishes with recipes to the menu.
            </p>
          ) : (
            <div className="space-y-6">
              <ShoppingListRows
                rows={list.rows}
                selected={selected}
                editable={editable}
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
                        {editable ? (
                          <Button
                            size="sm"
                            variant={ButtonVariant.OUTLINE}
                            onClick={() =>
                              apply(restoreShoppingRow(edits, row.key))
                            }
                            aria-label={`Put ${row.label} back`}
                          >
                            <Undo2 className="size-4" />
                            {row.label}
                          </Button>
                        ) : (
                          <span className="rounded-full bg-muted px-3 py-1 text-meta">
                            {row.label}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {data.uncounted.length > 0 && (
                <p className="text-meta text-muted-foreground">
                  Not counted, with no recipe: {data.uncounted.join(", ")}
                </p>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant={ButtonVariant.SECONDARY}
            onClick={copy}
            disabled={!list || list.rows.length === 0}
          >
            <Copy className="size-4" />
            Copy
          </Button>
          <Button variant={ButtonVariant.SECONDARY} asChild>
            <a
              href={menuPdfUrl(
                menu.slug,
                defaultShoppingPdfChoices(menu.printTheme),
                false,
              )}
              target="_blank"
              rel="noopener"
            >
              <ExternalLink className="size-4" />
              Open in new tab
            </a>
          </Button>
          <Button
            variant={ButtonVariant.ACCENT}
            onClick={onPrint}
            disabled={!list || list.rows.length === 0}
          >
            <Printer className="size-4" />
            Print or download
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
