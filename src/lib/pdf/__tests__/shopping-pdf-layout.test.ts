import { describe, expect, it } from "vitest";
import {
  layoutShoppingPages,
  type ShoppingPdfLayoutOptions,
} from "@/lib/pdf/shopping-pdf-layout";
import { PaperSize, ShoppingPdfSize, ShoppingPdfStyle } from "@/lib/types";
import type { ShoppingRow } from "@/lib/types/shopping-list-types";

function rows(count: number): ShoppingRow[] {
  return Array.from({ length: count }, (_, index) => ({
    key: `item-${index}`,
    label: `Item ${index}`,
    total: "200 g",
    parts: [
      {
        id: `part-${index}`,
        dishTitle: "Arancini",
        quantity: "200 g",
        name: `Item ${index}`,
        isOptional: false,
      },
    ],
    mergedKeys: [],
  }));
}

const twoColumns: ShoppingPdfLayoutOptions = {
  style: ShoppingPdfStyle.STANDARD,
  size: ShoppingPdfSize.SMALL,
  twoColumns: true,
  showDishes: true,
  paper: PaperSize.LETTER,
};

describe("layoutShoppingPages", () => {
  it("fills the left column before the right", () => {
    const pages = layoutShoppingPages(rows(60), twoColumns);
    const [left, right] = pages[0].columns.map((column) => column.rows);
    expect(left[0].key).toBe("item-0");
    expect(right[0].key).toBe(`item-${left.length}`);
  });

  it("keeps every row once, in order", () => {
    const list = rows(120);
    const pages = layoutShoppingPages(list, twoColumns);
    const keys = pages.flatMap((page) =>
      page.columns.flatMap((column) => column.rows.map((row) => row.key)),
    );
    expect(keys).toEqual(list.map((row) => row.key));
    expect(pages.length).toBeGreaterThan(1);
  });

  it("splits a short last page evenly", () => {
    const [page] = layoutShoppingPages(rows(10), twoColumns);
    const [left, right] = page.columns.map((column) => column.rows);
    expect(left).toHaveLength(5);
    expect(right).toHaveLength(5);
  });

  it("fits more rows on a page without dishes or at a smaller size", () => {
    const list = rows(200);
    const small = layoutShoppingPages(list, twoColumns).length;
    const large = layoutShoppingPages(list, {
      ...twoColumns,
      size: ShoppingPdfSize.LARGE,
    }).length;
    const bare = layoutShoppingPages(list, {
      ...twoColumns,
      showDishes: false,
    }).length;
    expect(large).toBeGreaterThan(small);
    expect(bare).toBeLessThan(small);
  });

  it("uses one column per page when asked", () => {
    const pages = layoutShoppingPages(rows(30), {
      ...twoColumns,
      twoColumns: false,
    });
    expect(pages.every((page) => page.columns.length === 1)).toBe(true);
  });
});
