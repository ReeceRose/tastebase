"use client";

import { ExternalLink, FileDown } from "lucide-react";
import { useId, useState } from "react";
import { RecipeExportPreview } from "@/components/modals/recipe-export-preview";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import {
  ButtonVariant,
  MenuPdfKind,
  PaperSize,
  ShoppingPdfSize,
  ShoppingPdfStyle,
} from "@/lib/types";
import type { MenuDetail, MenuPdfChoices } from "@/lib/types/menu-types";
import {
  defaultShoppingPdfChoices,
  menuPdfFilename,
  menuPdfUrl,
} from "@/lib/utils/menu-pdf-url";

interface MenuShoppingPrintDialogProps {
  menu: MenuDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STYLE_OPTIONS = [
  { value: ShoppingPdfStyle.STANDARD, label: "Standard" },
  { value: ShoppingPdfStyle.SIMPLE, label: "Simple" },
];

const STYLE_HINTS: Record<ShoppingPdfStyle, string> = {
  [ShoppingPdfStyle.STANDARD]:
    "Bold names with the amounts lined up on the right.",
  [ShoppingPdfStyle.SIMPLE]: "Plain text and checkboxes, like a typed list.",
};

const SIZE_OPTIONS = [
  { value: ShoppingPdfSize.SMALL, label: "Small" },
  { value: ShoppingPdfSize.MEDIUM, label: "Medium" },
  { value: ShoppingPdfSize.LARGE, label: "Large" },
];

const COLUMN_OPTIONS = [
  { value: "2", label: "Two" },
  { value: "1", label: "One" },
];

const PAPER_OPTIONS = [
  { value: PaperSize.LETTER, label: "Letter" },
  { value: PaperSize.A4, label: "A4" },
];

function toSize(value: string): ShoppingPdfSize {
  return (
    Object.values(ShoppingPdfSize).find((size) => size === value) ??
    ShoppingPdfSize.SMALL
  );
}

export function MenuShoppingPrintDialog({
  menu,
  open,
  onOpenChange,
}: MenuShoppingPrintDialogProps) {
  const dishesId = useId();
  const defaults = defaultShoppingPdfChoices(menu.printTheme);
  const [listStyle, setListStyle] = useState(defaults.listStyle);
  const [listSize, setListSize] = useState(defaults.listSize);
  const [twoColumns, setTwoColumns] = useState(defaults.twoColumns);
  const [showDishes, setShowDishes] = useState(defaults.showDishes);
  const [paper, setPaper] = useState(defaults.paper);
  const [attempt, setAttempt] = useState(0);
  const choices: MenuPdfChoices = {
    ...defaults,
    paper,
    listStyle,
    listSize,
    twoColumns,
    showDishes,
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Print the shopping list</DialogTitle>
          <DialogDescription>{menu.title}</DialogDescription>
        </DialogHeader>

        <div className="grid min-w-0 gap-5 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
          <div className="space-y-4">
            <SegmentedControl
              label="Style"
              options={STYLE_OPTIONS}
              value={listStyle}
              onValueChange={(value) =>
                setListStyle(
                  value === ShoppingPdfStyle.SIMPLE
                    ? ShoppingPdfStyle.SIMPLE
                    : ShoppingPdfStyle.STANDARD,
                )
              }
            />
            <p className="text-meta text-muted-foreground">
              {STYLE_HINTS[listStyle]}
            </p>
            <SegmentedControl
              label="Text size"
              options={SIZE_OPTIONS}
              value={listSize}
              onValueChange={(value) => setListSize(toSize(value))}
            />
            <SegmentedControl
              label="Columns"
              options={COLUMN_OPTIONS}
              value={twoColumns ? "2" : "1"}
              onValueChange={(value) => setTwoColumns(value === "2")}
            />
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor={dishesId}>Dish under each item</Label>
              <Switch
                id={dishesId}
                checked={showDishes}
                onCheckedChange={setShowDishes}
              />
            </div>
            <SegmentedControl
              label="Paper size"
              options={PAPER_OPTIONS}
              value={paper}
              onValueChange={(value) =>
                setPaper(
                  value === PaperSize.A4 ? PaperSize.A4 : PaperSize.LETTER,
                )
              }
            />
          </div>

          <div className="max-h-[45dvh] overflow-y-auto rounded-control bg-muted p-3 md:max-h-[62dvh]">
            {open && (
              <RecipeExportPreview
                key={attempt}
                url={menuPdfUrl(menu.slug, choices, false)}
                onRetry={() => setAttempt((value) => value + 1)}
              />
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant={ButtonVariant.SECONDARY} asChild>
            <a
              href={menuPdfUrl(menu.slug, choices, false)}
              target="_blank"
              rel="noopener"
            >
              <ExternalLink className="size-4" />
              Open in new tab
            </a>
          </Button>
          <Button variant={ButtonVariant.ACCENT} asChild>
            <a
              href={menuPdfUrl(menu.slug, choices, true)}
              download={menuPdfFilename(menu.slug, MenuPdfKind.SHOPPING)}
            >
              <FileDown className="size-4" />
              Download PDF
            </a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
