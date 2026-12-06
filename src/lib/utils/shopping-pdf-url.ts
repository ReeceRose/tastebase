import {
  type MeasurementUnit,
  PaperSize,
  ShoppingPdfSize,
  ShoppingPdfStyle,
} from "@/lib/types";
import type { ShoppingPdfChoices } from "@/lib/types/shopping-pdf-types";

export const DEFAULT_SHOPPING_PDF_CHOICES: ShoppingPdfChoices = {
  paper: PaperSize.LETTER,
  listStyle: ShoppingPdfStyle.STANDARD,
  listSize: ShoppingPdfSize.SMALL,
  twoColumns: true,
  showDishes: true,
};

export function setShoppingPdfQuery(
  query: URLSearchParams,
  choices: ShoppingPdfChoices,
): void {
  query.set("style", choices.listStyle);
  query.set("size", choices.listSize);
  query.set("columns", choices.twoColumns ? "2" : "1");
  if (!choices.showDishes) query.set("dishes", "0");
}

export function shoppingPdfFilename(slug: string): string {
  return `${slug.replace(/[^a-zA-Z0-9-]/g, "-")}-shopping-list.pdf`;
}

export function recipeShoppingPdfUrl(
  slug: string,
  servings: number | null,
  system: MeasurementUnit,
  choices: ShoppingPdfChoices,
  download: boolean,
): string {
  const query = new URLSearchParams({ units: system });
  if (servings) query.set("servings", String(servings));
  setShoppingPdfQuery(query, choices);
  if (choices.paper !== PaperSize.LETTER) query.set("paper", choices.paper);
  if (download) query.set("download", "1");
  return `/api/recipe-shopping-pdf/${encodeURIComponent(slug)}?${query}`;
}
