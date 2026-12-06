import { renderToBuffer } from "@react-pdf/renderer";
import { MenuCardFineDining } from "@/components/pdf/menu-card-fine-dining";
import { MenuCardMarket } from "@/components/pdf/menu-card-market";
import { MenuPrepSheetPdf } from "@/components/pdf/menu-prep-sheet-pdf";
import { loadMenuShoppingData } from "@/lib/menus/menu-shopping";
import {
  renderShoppingPdf,
  shoppingLayoutOptions,
} from "@/lib/pdf/render-shopping-pdf";
import { type MeasurementUnit, MenuPdfKind, MenuPrintTheme } from "@/lib/types";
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
    return renderShoppingPdf({
      title: menu.title,
      author: menu.ownerName,
      subtitle: props.dateLabel,
      list,
      uncounted,
      options: shoppingLayoutOptions(choices),
    });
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
