import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import "@/lib/pdf/recipe-pdf-fonts";
import { standardFontText } from "@/lib/pdf/recipe-pdf-text";
import {
  layoutShoppingPages,
  SHOPPING_PDF_BOX_GAP,
  SHOPPING_PDF_COLUMN_GAP,
  SHOPPING_PDF_MARGIN,
  SHOPPING_SIMPLE_LINE_HEIGHT,
  SHOPPING_SIMPLE_METRICS,
  shoppingDishList,
  shoppingSimpleLine,
} from "@/lib/pdf/shopping-pdf-layout";
import { PaperSize } from "@/lib/types";
import type { ShoppingPdfProps } from "@/lib/types/shopping-pdf-types";

const INK = "#000000";
const MUTED = "#555555";

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    color: INK,
    backgroundColor: "#ffffff",
    paddingTop: SHOPPING_PDF_MARGIN.top,
    paddingBottom: SHOPPING_PDF_MARGIN.bottom,
    paddingHorizontal: SHOPPING_PDF_MARGIN.side,
  },
  title: { fontFamily: "Helvetica-Bold", fontSize: 15, lineHeight: 1.25 },
  date: { fontSize: 10, lineHeight: 1.25, marginTop: 2, marginBottom: 14 },
  gap: { marginBottom: 14 },
  columns: { flexDirection: "row", gap: SHOPPING_PDF_COLUMN_GAP },
  column: { flex: 1 },
  row: { flexDirection: "row", gap: SHOPPING_PDF_BOX_GAP },
  box: { borderWidth: 0.75, borderColor: INK },
  text: { flex: 1, lineHeight: SHOPPING_SIMPLE_LINE_HEIGHT },
  dishes: { fontFamily: "Helvetica-Oblique", color: MUTED },
  empty: { fontSize: 10.5 },
  note: { fontSize: 9, color: MUTED, marginTop: 12 },
  pageNumber: {
    position: "absolute",
    bottom: 22,
    right: SHOPPING_PDF_MARGIN.side,
    fontSize: 9,
    color: MUTED,
  },
});

export function ShoppingListSimplePdf({
  title,
  author,
  subtitle,
  list,
  uncounted,
  options,
}: ShoppingPdfProps) {
  const metrics = SHOPPING_SIMPLE_METRICS[options.size];
  const pages = layoutShoppingPages(list.rows, options);
  const size = options.paper === PaperSize.A4 ? "A4" : "LETTER";
  const boxStyle = {
    width: metrics.box,
    height: metrics.box,
    marginTop: (metrics.text * SHOPPING_SIMPLE_LINE_HEIGHT - metrics.box) / 2,
  };

  return (
    <Document title={`${title} shopping list`} author={author}>
      {pages.map((page, pageIndex) => (
        <Page key={page.key} size={size} style={styles.page}>
          {pageIndex === 0 ? (
            <View>
              <Text style={styles.title}>
                {standardFontText(title)} shopping list
              </Text>
              {subtitle ? (
                <Text style={styles.date}>{standardFontText(subtitle)}</Text>
              ) : (
                <View style={styles.gap} />
              )}
              {list.rows.length === 0 ? (
                <Text style={styles.empty}>Nothing to buy yet.</Text>
              ) : null}
            </View>
          ) : null}
          <View style={styles.columns}>
            {page.columns.map((column) => (
              <View key={column.key} style={styles.column}>
                {column.rows.map((row) => (
                  <View
                    key={row.key}
                    style={[styles.row, { paddingVertical: metrics.padding }]}
                    wrap={false}
                  >
                    <View style={[styles.box, boxStyle]} />
                    <Text style={[styles.text, { fontSize: metrics.text }]}>
                      {standardFontText(shoppingSimpleLine(row))}
                      {options.showDishes && shoppingDishList(row) ? (
                        <Text style={styles.dishes}>
                          {`  (${standardFontText(shoppingDishList(row))})`}
                        </Text>
                      ) : null}
                    </Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
          {pageIndex === pages.length - 1 && uncounted.length > 0 ? (
            <Text style={styles.note}>
              Not counted, with no recipe:{" "}
              {standardFontText(uncounted.join(", "))}
            </Text>
          ) : null}
          <Text
            fixed
            style={styles.pageNumber}
            render={({ pageNumber, totalPages }) =>
              totalPages > 1 ? `${pageNumber} of ${totalPages}` : ""
            }
          />
        </Page>
      ))}
    </Document>
  );
}
