"use client";

import { ShoppingBasket } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { RecipeShoppingDialog } from "@/components/modals/recipe-shopping-dialog";
import { ShoppingPrintDialog } from "@/components/modals/shopping-print-dialog";
import { Button } from "@/components/ui/button";
import { ButtonVariant, type MeasurementUnit } from "@/lib/types";
import {
  recipeShoppingPdfUrl,
  shoppingPdfFilename,
} from "@/lib/utils/shopping-pdf-url";
import { recipeShoppingHref } from "@/lib/utils/shopping-url";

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
  const shoppingHref = recipeShoppingHref(slug, {
    servings: factor === 1 ? null : servings,
    units: system,
  });

  return (
    <>
      <Button variant={ButtonVariant.SECONDARY} className="md:hidden" asChild>
        <Link href={shoppingHref}>
          <ShoppingBasket className="size-4" />
          Shopping list
        </Link>
      </Button>
      <Button
        size="sm"
        variant={ButtonVariant.SECONDARY}
        className="hidden md:inline-flex"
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
        shoppingHref={shoppingHref}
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
