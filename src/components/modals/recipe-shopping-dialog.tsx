"use client";

import { Copy, ExternalLink, Printer } from "lucide-react";
import Link from "next/link";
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
import { getRecipeShoppingData } from "@/lib/server-actions/recipe-shopping-actions";
import { ButtonVariant, type MeasurementUnit } from "@/lib/types";
import type { ShoppingData } from "@/lib/types/shopping-list-types";
import { copyText } from "@/lib/utils/copy-text";
import {
  buildShoppingList,
  EMPTY_SHOPPING_EDITS,
  recipeShoppingSubtitle,
  scaleShoppingSources,
  shoppingListText,
} from "@/lib/utils/shopping-list";
import {
  DEFAULT_SHOPPING_PDF_CHOICES,
  recipeShoppingPdfUrl,
} from "@/lib/utils/shopping-pdf-url";

interface RecipeShoppingDialogProps {
  slug: string;
  title: string;
  servings: number | null;
  factor: number;
  system: MeasurementUnit;
  shoppingHref: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPrint: () => void;
}

const NO_SELECTION: string[] = [];

export function RecipeShoppingDialog({
  slug,
  title,
  servings,
  factor,
  system,
  shoppingHref,
  open,
  onOpenChange,
  onPrint,
}: RecipeShoppingDialogProps) {
  const [data, setData] = useState<ShoppingData | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getRecipeShoppingData(slug)
      .then((result) => {
        if (result.success) setData(result.data);
        else setFailed(true);
      })
      .catch(() => setFailed(true));
  }, [slug]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const list = useMemo(
    () =>
      data
        ? buildShoppingList(
            scaleShoppingSources(data.sources, factor),
            EMPTY_SHOPPING_EDITS,
            system,
          )
        : null,
    [data, factor, system],
  );

  const copy = async () => {
    if (!list) return;
    if (await copyText(shoppingListText(title, list))) {
      toast.success("Shopping list copied");
    } else {
      toast.error("Couldn't copy the list. Print or download it instead.");
    }
  };

  const subtitle = recipeShoppingSubtitle(servings);
  const isEmpty = !list || list.rows.length === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Shopping list</DialogTitle>
          <DialogDescription>
            {subtitle ? `${title}, ${subtitle}.` : `${title}.`} Recipes it links
            to are added in, and the same ingredient is added up.
          </DialogDescription>
        </DialogHeader>

        <div>
          <Button variant={ButtonVariant.OUTLINE} asChild>
            <Link href={shoppingHref}>Tick off as you shop</Link>
          </Button>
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
          ) : !list ? (
            <ShoppingListSkeleton />
          ) : list.rows.length === 0 ? (
            <p className="py-6 text-center text-body text-muted-foreground">
              Nothing to buy yet.
            </p>
          ) : (
            <ShoppingListRows
              rows={list.rows}
              selected={NO_SELECTION}
              editable={false}
              onToggle={() => null}
              onSeparate={() => null}
            />
          )}
        </div>

        <DialogFooter>
          <Button
            variant={ButtonVariant.SECONDARY}
            onClick={copy}
            disabled={isEmpty}
          >
            <Copy className="size-4" />
            Copy
          </Button>
          <Button variant={ButtonVariant.SECONDARY} asChild>
            <a
              href={recipeShoppingPdfUrl(
                slug,
                servings,
                system,
                DEFAULT_SHOPPING_PDF_CHOICES,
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
            disabled={isEmpty}
          >
            <Printer className="size-4" />
            Print or download
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
