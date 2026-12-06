import { PaperSize, ShoppingPdfSize, ShoppingPdfStyle } from "@/lib/types";
import type { ShoppingRow } from "@/lib/types/shopping-list-types";

export interface ShoppingPdfMetrics {
  text: number;
  meta: number;
  padding: number;
  box: number;
}

export interface ShoppingPdfLayoutOptions {
  style: ShoppingPdfStyle;
  size: ShoppingPdfSize;
  twoColumns: boolean;
  showDishes: boolean;
  paper: PaperSize;
}

type RowColumns = ShoppingRow[][];

export interface ShoppingPdfColumn {
  key: string;
  rows: ShoppingRow[];
}

export interface ShoppingPdfPage {
  key: string;
  columns: ShoppingPdfColumn[];
}

export const SHOPPING_PDF_METRICS: Record<ShoppingPdfSize, ShoppingPdfMetrics> =
  {
    [ShoppingPdfSize.SMALL]: { text: 9, meta: 7.5, padding: 3, box: 8 },
    [ShoppingPdfSize.MEDIUM]: { text: 10.5, meta: 8.5, padding: 4, box: 10 },
    [ShoppingPdfSize.LARGE]: { text: 13, meta: 10, padding: 6, box: 12 },
  };

export const SHOPPING_SIMPLE_METRICS: Record<
  ShoppingPdfSize,
  ShoppingPdfMetrics
> = {
  [ShoppingPdfSize.SMALL]: { text: 9.5, meta: 9.5, padding: 1.5, box: 7 },
  [ShoppingPdfSize.MEDIUM]: { text: 11, meta: 11, padding: 2, box: 8 },
  [ShoppingPdfSize.LARGE]: { text: 13, meta: 13, padding: 3, box: 9.5 },
};

export const SHOPPING_SIMPLE_LINE_HEIGHT = 1.3;

export const SHOPPING_PDF_MARGIN = { top: 40, bottom: 48, side: 44 };
export const SHOPPING_PDF_COLUMN_GAP = 24;
export const SHOPPING_PDF_LINE_HEIGHT = 1.25;
export const SHOPPING_PDF_BOX_GAP = 8;

const PAGE_POINTS: Record<PaperSize, { width: number; height: number }> = {
  [PaperSize.LETTER]: { width: 612, height: 792 },
  [PaperSize.A4]: { width: 595.28, height: 841.89 },
};

// Eyebrow, title and date with its rule, in points
const HEADER_HEIGHT = 76;
// Title and date line of the simple style
const SIMPLE_HEADER_HEIGHT = 50;
// Helvetica, with room for italic dish names
const SIMPLE_CHAR_WIDTH = 0.52;
// Bricolage is wide; overestimating keeps a column from spilling onto a new page
const BOLD_CHAR_WIDTH = 0.58;
const REGULAR_CHAR_WIDTH = 0.52;
const SAFETY = 0.97;

export function shoppingDishList(row: ShoppingRow): string {
  return [...new Set(row.parts.map((part) => part.dishTitle))]
    .filter(Boolean)
    .join(", ");
}

function columnWidth(options: ShoppingPdfLayoutOptions): number {
  const page = PAGE_POINTS[options.paper];
  const body = page.width - SHOPPING_PDF_MARGIN.side * 2;
  return options.twoColumns ? (body - SHOPPING_PDF_COLUMN_GAP) / 2 : body;
}

export function shoppingSimpleLine(row: ShoppingRow): string {
  return row.total ? `${row.label} – ${row.total}` : row.label;
}

function lineCount(text: string, width: number, charWidth: number): number {
  const perLine = Math.max(1, Math.floor(width / charWidth));
  return Math.max(1, Math.ceil(text.length / perLine));
}

export function estimateShoppingRowHeight(
  row: ShoppingRow,
  options: ShoppingPdfLayoutOptions,
): number {
  if (options.style === ShoppingPdfStyle.SIMPLE) {
    return estimateSimpleRowHeight(row, options);
  }
  const metrics = SHOPPING_PDF_METRICS[options.size];
  const textWidth =
    columnWidth(options) - metrics.box - SHOPPING_PDF_BOX_GAP - 12;
  const labelLines = lineCount(
    `${row.label}  ${row.total}`,
    textWidth,
    metrics.text * BOLD_CHAR_WIDTH,
  );
  let height = labelLines * metrics.text * SHOPPING_PDF_LINE_HEIGHT;
  if (options.showDishes && shoppingDishList(row)) {
    const dishLines = lineCount(
      shoppingDishList(row),
      textWidth,
      metrics.meta * REGULAR_CHAR_WIDTH,
    );
    height += 1 + dishLines * metrics.meta * SHOPPING_PDF_LINE_HEIGHT;
  }
  return height + metrics.padding * 2 + 0.5;
}

function estimateSimpleRowHeight(
  row: ShoppingRow,
  options: ShoppingPdfLayoutOptions,
): number {
  const metrics = SHOPPING_SIMPLE_METRICS[options.size];
  const textWidth = columnWidth(options) - metrics.box - SHOPPING_PDF_BOX_GAP;
  const text =
    options.showDishes && shoppingDishList(row)
      ? `${shoppingSimpleLine(row)}  (${shoppingDishList(row)})`
      : shoppingSimpleLine(row);
  const lines = lineCount(text, textWidth, metrics.text * SIMPLE_CHAR_WIDTH);
  return (
    lines * metrics.text * SHOPPING_SIMPLE_LINE_HEIGHT + metrics.padding * 2
  );
}

// Fills each column top to bottom, so an alphabetical list reads down
export function layoutShoppingPages(
  rows: ShoppingRow[],
  options: ShoppingPdfLayoutOptions,
): ShoppingPdfPage[] {
  const page = PAGE_POINTS[options.paper];
  const body =
    (page.height - SHOPPING_PDF_MARGIN.top - SHOPPING_PDF_MARGIN.bottom) *
    SAFETY;
  const columnsPerPage = options.twoColumns ? 2 : 1;
  const pages: RowColumns[] = [];
  let current: RowColumns = [[]];
  const header =
    options.style === ShoppingPdfStyle.SIMPLE
      ? SIMPLE_HEADER_HEIGHT
      : HEADER_HEIGHT;
  let room = body - header;

  for (const row of rows) {
    const height = estimateShoppingRowHeight(row, options);
    const column = current[current.length - 1];
    if (height > room && column.length > 0) {
      if (current.length < columnsPerPage) {
        current.push([]);
        room = pages.length === 0 ? body - header : body;
      } else {
        pages.push(current);
        current = [[]];
        room = body;
      }
    }
    current[current.length - 1].push(row);
    room -= height;
  }
  const rest = current.flat();
  pages.push(options.twoColumns ? balanceColumns(rest, options) : [rest]);
  return pages.map((columns, pageIndex) => ({
    key: `page-${pageIndex + 1}`,
    columns: columns.map((columnRows, columnIndex) => ({
      key: `page-${pageIndex + 1}-column-${columnIndex + 1}`,
      rows: columnRows,
    })),
  }));
}

// The last page splits its rows evenly instead of filling the left column first
function balanceColumns(
  rows: ShoppingRow[],
  options: ShoppingPdfLayoutOptions,
): RowColumns {
  const heights = rows.map((row) => estimateShoppingRowHeight(row, options));
  const total = heights.reduce((sum, height) => sum + height, 0);
  let left = 0;
  let split = 0;
  while (split < rows.length && left + heights[split] / 2 < total / 2) {
    left += heights[split];
    split += 1;
  }
  return [rows.slice(0, split), rows.slice(split)];
}
