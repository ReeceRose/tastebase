import {
  MenuPdfKind,
  type MenuPrintTheme,
  PaperSize,
  ShoppingPdfSize,
  ShoppingPdfStyle,
} from "@/lib/types";
import type { MenuPdfChoices } from "@/lib/types/menu-types";

export function menuPdfFilename(slug: string, kind: MenuPdfKind): string {
  const name = slug.replace(/[^a-zA-Z0-9-]/g, "-");
  if (kind === MenuPdfKind.PREP) return `${name}-prep-plan.pdf`;
  if (kind === MenuPdfKind.SHOPPING) return `${name}-shopping-list.pdf`;
  return `${name}-menu.pdf`;
}

export function defaultShoppingPdfChoices(
  theme: MenuPrintTheme,
): MenuPdfChoices {
  return {
    kind: MenuPdfKind.SHOPPING,
    theme,
    subtitle: "",
    showDescriptions: false,
    showTimes: false,
    pagePerCourse: false,
    paper: PaperSize.LETTER,
    listStyle: ShoppingPdfStyle.STANDARD,
    listSize: ShoppingPdfSize.SMALL,
    twoColumns: true,
    showDishes: true,
  };
}

export function menuPdfUrl(
  slug: string,
  choices: MenuPdfChoices,
  download: boolean,
): string {
  const query = new URLSearchParams({ kind: choices.kind });
  if (choices.kind === MenuPdfKind.MENU) {
    query.set("theme", choices.theme);
    if (choices.subtitle.trim()) query.set("subtitle", choices.subtitle.trim());
    query.set("descriptions", choices.showDescriptions ? "1" : "0");
    if (choices.showTimes) query.set("times", "1");
    if (choices.pagePerCourse) query.set("perCourse", "1");
  }
  if (choices.kind === MenuPdfKind.SHOPPING) {
    query.set("style", choices.listStyle);
    query.set("size", choices.listSize);
    query.set("columns", choices.twoColumns ? "2" : "1");
    if (!choices.showDishes) query.set("dishes", "0");
  }
  if (choices.paper !== PaperSize.LETTER) query.set("paper", choices.paper);
  if (download) query.set("download", "1");
  return `/api/menu-pdf/${encodeURIComponent(slug)}?${query}`;
}
