"use client";

import { Copy, ExternalLink, Printer } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ShoppingListEditor } from "@/components/lists/shopping-list-editor";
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
import { useShoppingEdits } from "@/hooks/use-shopping-edits";
import { getMenuShoppingData } from "@/lib/server-actions/menu-shopping-actions";
import { ButtonVariant, type MeasurementUnit } from "@/lib/types";
import type { MenuDetail } from "@/lib/types/menu-types";
import type { ShoppingData } from "@/lib/types/shopping-list-types";
import { copyText } from "@/lib/utils/copy-text";
import {
  defaultShoppingPdfChoices,
  menuPdfUrl,
} from "@/lib/utils/menu-pdf-url";
import { buildShoppingList, shoppingListText } from "@/lib/utils/shopping-list";
import { menuShoppingHref } from "@/lib/utils/shopping-url";

interface MenuShoppingDialogProps {
  menu: MenuDetail;
  system: MeasurementUnit;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPrint: () => void;
}

const NO_SELECTION: string[] = [];

export function MenuShoppingDialog({
  menu,
  system,
  open,
  onOpenChange,
  onPrint,
}: MenuShoppingDialogProps) {
  const [data, setData] = useState<ShoppingData | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const { edits, apply } = useShoppingEdits(menu.id, menu.shoppingEdits);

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

  const copy = async () => {
    if (!list) return;
    if (await copyText(shoppingListText(menu.title, list))) {
      toast.success("Shopping list copied");
    } else {
      toast.error("Couldn't copy the list. Print or download it instead.");
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setEditing(false);
        onOpenChange(next);
      }}
    >
      <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Shopping list</DialogTitle>
          <DialogDescription>
            Everything the menu's recipes call for, added up for each dish's
            servings.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          <Button variant={ButtonVariant.OUTLINE} asChild>
            <Link href={menuShoppingHref(menu.slug)}>Tick off as you shop</Link>
          </Button>
          {menu.isOwner && (
            <Button
              variant={ButtonVariant.OUTLINE}
              onClick={() => setEditing((current) => !current)}
            >
              {editing ? "Done editing" : "Edit list"}
            </Button>
          )}
        </div>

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
              {editing ? (
                <ShoppingListEditor list={list} edits={edits} onApply={apply} />
              ) : (
                <>
                  <ShoppingListRows
                    rows={list.rows}
                    selected={NO_SELECTION}
                    editable={false}
                    onToggle={() => null}
                    onSeparate={() => null}
                  />
                  {list.removed.length > 0 && (
                    <p className="text-meta text-muted-foreground">
                      Not on the list:{" "}
                      {list.removed.map((row) => row.label).join(", ")}
                    </p>
                  )}
                </>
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
