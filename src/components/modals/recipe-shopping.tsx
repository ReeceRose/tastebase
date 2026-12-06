"use client";

import { ShoppingBasket } from "lucide-react";
import { useState } from "react";
import { RecipeShoppingDialog } from "@/components/modals/recipe-shopping-dialog";
import { ShoppingPrintDialog } from "@/components/modals/shopping-print-dialog";
import { Button } from "@/components/ui/button";
import { ButtonVariant, type MeasurementUnit } from "@/lib/types";
import {
  recipeShoppingPdfUrl,
  shoppingPdfFilename,
} from "@/lib/utils/shopping-pdf-url";

interface RecipeShoppingProps {
  slug: string;
  title: string;
  servings: number | null;
  factor: number;
  system: MeasurementUnit;
}

export function RecipeShopping({
  slug,
  title,
  servings,
  factor,
  system,
}: RecipeShoppingProps) {
  const [listOpen, setListOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant={ButtonVariant.SECONDARY}
        onClick={() => setListOpen(true)}
      >
        <ShoppingBasket className="size-4" />
        Shopping list
      </Button>
      <RecipeShoppingDialog
        slug={slug}
        title={title}
        servings={servings}
        factor={factor}
        system={system}
        open={listOpen}
        onOpenChange={setListOpen}
        onPrint={() => {
          setListOpen(false);
          setPrintOpen(true);
        }}
      />
      <ShoppingPrintDialog
        title={title}
        filename={shoppingPdfFilename(slug)}
        urlFor={(choices, download) =>
          recipeShoppingPdfUrl(slug, servings, system, choices, download)
        }
        open={printOpen}
        onOpenChange={setPrintOpen}
      />
    </>
  );
}
