import { renderToBuffer } from "@react-pdf/renderer";
import { ShoppingListPdf } from "@/components/pdf/shopping-list-pdf";
import { ShoppingListSimplePdf } from "@/components/pdf/shopping-list-simple-pdf";
import type { ShoppingPdfLayoutOptions } from "@/lib/pdf/shopping-pdf-layout";
import { ShoppingPdfStyle } from "@/lib/types";
import type {
  ShoppingPdfChoices,
  ShoppingPdfProps,
} from "@/lib/types/shopping-pdf-types";

export function shoppingLayoutOptions(
  choices: ShoppingPdfChoices,
): ShoppingPdfLayoutOptions {
  return {
    style: choices.listStyle,
    size: choices.listSize,
    twoColumns: choices.twoColumns,
    showDishes: choices.showDishes,
    paper: choices.paper,
  };
}

export function renderShoppingPdf(props: ShoppingPdfProps): Promise<Buffer> {
  return renderToBuffer(
    props.options.style === ShoppingPdfStyle.SIMPLE ? (
      <ShoppingListSimplePdf {...props} />
    ) : (
      <ShoppingListPdf {...props} />
    ),
  );
}
