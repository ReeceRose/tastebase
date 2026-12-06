import { renderToBuffer } from "@react-pdf/renderer";
import { MenuCardFineDining } from "@/components/pdf/menu-card-fine-dining";
import { MenuCardMarket } from "@/components/pdf/menu-card-market";
import { MenuPrepSheetPdf } from "@/components/pdf/menu-prep-sheet-pdf";
import { MenuShoppingListPdf } from "@/components/pdf/menu-shopping-list-pdf";
import { MenuShoppingListSimplePdf } from "@/components/pdf/menu-shopping-list-simple-pdf";
import { loadMenuShoppingData } from "@/lib/menus/menu-shopping";
import {
  type MeasurementUnit,
  MenuPdfKind,
  MenuPrintTheme,
  ShoppingPdfStyle,
} from "@/lib/types";
import type { MenuDetail, MenuPdfChoices } from "@/lib/types/menu-types";
import { formatMenuDate } from "@/lib/utils/menus";
import { buildShoppingList } from "@/lib/utils/shopping-list";

export async function renderMenuPdf(
  menu: MenuDetail,
  choices: MenuPdfChoices,
  system: MeasurementUnit,
  viewerId: string,
): Promise<Buffer> {
  const props = { menu, choices, dateLabel: formatMenuDate(menu.eventDate) };
  if (choices.kind === MenuPdfKind.SHOPPING) {
    const { sources, uncounted } = await loadMenuShoppingData(menu, viewerId);
    const list = buildShoppingList(sources, menu.shoppingEdits, system);
    const shopping = {
      menu,
      list,
      uncounted,
      dateLabel: props.dateLabel,
      options: {
        style: choices.listStyle,
        size: choices.listSize,
        twoColumns: choices.twoColumns,
        showDishes: choices.showDishes,
        paper: choices.paper,
      },
    };
    return renderToBuffer(
      choices.listStyle === ShoppingPdfStyle.SIMPLE ? (
        <MenuShoppingListSimplePdf {...shopping} />
      ) : (
        <MenuShoppingListPdf {...shopping} />
      ),
    );
  }
  if (choices.kind === MenuPdfKind.PREP) {
    return renderToBuffer(<MenuPrepSheetPdf {...props} />);
  }
  return renderToBuffer(
    choices.theme === MenuPrintTheme.MARKET ? (
      <MenuCardMarket {...props} />
    ) : (
      <MenuCardFineDining {...props} />
    ),
  );
}
