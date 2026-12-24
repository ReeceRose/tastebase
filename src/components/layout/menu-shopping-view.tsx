"use client";

import { useMemo } from "react";
import { ShoppingView } from "@/components/layout/shopping-view";
import { ShoppingListEditor } from "@/components/lists/shopping-list-editor";
import { useShoppingEdits } from "@/hooks/use-shopping-edits";
import type { MeasurementUnit } from "@/lib/types";
import type { MenuShopping } from "@/lib/types/shopping-list-types";
import {
  defaultShoppingPdfChoices,
  menuPdfUrl,
} from "@/lib/utils/menu-pdf-url";
import { formatShortMenuDate } from "@/lib/utils/menus";
import { buildShoppingList, shoppingNeeds } from "@/lib/utils/shopping-list";

interface MenuShoppingViewProps {
  shopping: MenuShopping;
  system: MeasurementUnit;
}

export function MenuShoppingView({ shopping, system }: MenuShoppingViewProps) {
  const { menu, data } = shopping;
  const { edits, apply } = useShoppingEdits(menu.id, menu.shoppingEdits);
  const { list, needs } = useMemo(
    () => ({
      list: buildShoppingList(data.sources, edits, system),
      needs: shoppingNeeds(data.sources, edits),
    }),
    [data.sources, edits, system],
  );
  const canEdit =
    menu.isOwner && (list.rows.length > 0 || list.removed.length > 0);

  return (
    <ShoppingView
      listId={`menu:${menu.id}`}
      slug={menu.slug}
      title={menu.title}
      subtitle={formatShortMenuDate(menu.eventDate)}
      list={list}
      needs={needs}
      uncounted={data.uncounted}
      emptyHint={
        list.removed.length > 0
          ? "Everything has been taken off this list."
          : "Add dishes with recipes to the menu to see them here."
      }
      backHref={`/menus/${menu.slug}`}
      backLabel="Back to menu"
      pdfUrlFor={(choices, download) =>
        menuPdfUrl(
          menu.slug,
          { ...defaultShoppingPdfChoices(menu.printTheme), ...choices },
          download,
        )
      }
      editor={
        canEdit ? (
          <ShoppingListEditor list={list} edits={edits} onApply={apply} />
        ) : null
      }
    />
  );
}
