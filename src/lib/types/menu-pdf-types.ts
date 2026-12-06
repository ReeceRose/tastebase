import type { PaperSize } from "@/lib/types";
import type { MenuDetail, MenuPdfChoices } from "@/lib/types/menu-types";
import type { ShoppingList } from "@/lib/types/shopping-list-types";

export interface MenuCardProps {
  menu: MenuDetail;
  choices: MenuPdfChoices;
  dateLabel: string;
}

export interface MenuShoppingPdfProps {
  menu: MenuDetail;
  list: ShoppingList;
  uncounted: string[];
  dateLabel: string;
  paper: PaperSize;
}
