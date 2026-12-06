import type { ShoppingPdfLayoutOptions } from "@/lib/pdf/shopping-pdf-layout";
import type { PaperSize, ShoppingPdfSize, ShoppingPdfStyle } from "@/lib/types";
import type { ShoppingList } from "@/lib/types/shopping-list-types";

// What the print dialog lets someone pick for a shopping list PDF
export interface ShoppingPdfChoices {
  paper: PaperSize;
  listStyle: ShoppingPdfStyle;
  listSize: ShoppingPdfSize;
  twoColumns: boolean;
  showDishes: boolean;
}

export interface ShoppingPdfProps {
  title: string;
  author: string;
  // The menu's date or the recipe's servings; empty leaves the line out
  subtitle: string;
  list: ShoppingList;
  uncounted: string[];
  options: ShoppingPdfLayoutOptions;
}
