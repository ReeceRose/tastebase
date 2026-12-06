import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { PDF_INK, PDF_INK_MUTED } from "@/lib/pdf/recipe-pdf-colours";
import { PDF_FONT_FAMILY } from "@/lib/pdf/recipe-pdf-fonts";
import { pdfText } from "@/lib/pdf/recipe-pdf-text";
import {
  layoutShoppingPages,
  SHOPPING_PDF_BOX_GAP,
  SHOPPING_PDF_COLUMN_GAP,
  SHOPPING_PDF_LINE_HEIGHT,
  SHOPPING_PDF_MARGIN,
  SHOPPING_PDF_METRICS,
  shoppingDishList,
} from "@/lib/pdf/shopping-pdf-layout";
import { PaperSize } from "@/lib/types";
import type { ShoppingPdfProps } from "@/lib/types/shopping-pdf-types";

const styles = StyleSheet.create({
  page: {
    fontFamily: PDF_FONT_FAMILY,
    color: PDF_INK,
    backgroundColor: "#ffffff",
    paddingTop: SHOPPING_PDF_MARGIN.top,
    paddingBottom: SHOPPING_PDF_MARGIN.bottom,
    paddingHorizontal: SHOPPING_PDF_MARGIN.side,
  },
  eyebrow: { fontSize: 10, fontWeight: 700, color: PDF_INK_MUTED },
  title: { fontSize: 24, fontWeight: 800, marginTop: 2 },
  subtitle: { fontSize: 11, fontWeight: 700, marginTop: 4 },
  rule: {
    marginTop: 10,
    marginBottom: 4,
    borderBottomWidth: 2,
    borderBottomColor: PDF_INK,
  },
  columns: { flexDirection: "row", gap: SHOPPING_PDF_COLUMN_GAP },
  column: { flex: 1 },
  row: {
    flexDirection: "row",
    gap: SHOPPING_PDF_BOX_GAP,
    borderBottomWidth: 0.5,
    borderBottomColor: "#c9ccc4",
  },
  box: { borderColor: PDF_INK },
  body: { flex: 1 },
  line: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  label: { fontWeight: 700, flex: 1 },
  total: {
    fontWeight: 700,
    textAlign: "right",
    flexShrink: 0,
    maxWidth: "45%",
  },
  meta: { color: PDF_INK_MUTED, marginTop: 1 },
  empty: { fontSize: 10.5, color: PDF_INK_MUTED, marginTop: 8 },
  note: { fontSize: 9, color: PDF_INK_MUTED, marginTop: 12 },
  pageNumber: {
    position: "absolute",
    bottom: 22,
    right: SHOPPING_PDF_MARGIN.side,
    fontSize: 9,
    color: PDF_INK_MUTED,
  },
});

export function ShoppingListPdf({
  title,
  author,
  subtitle,
  list,
  uncounted,
  options,
}: ShoppingPdfProps) {
  const metrics = SHOPPING_PDF_METRICS[options.size];
  const pages = layoutShoppingPages(list.rows, options);
  const size = options.paper === PaperSize.A4 ? "A4" : "LETTER";
  const textSize = {
    fontSize: metrics.text,
    lineHeight: SHOPPING_PDF_LINE_HEIGHT,
  };
  const metaSize = {
    fontSize: metrics.meta,
    lineHeight: SHOPPING_PDF_LINE_HEIGHT,
  };

  return (
    <Document title={`${title} shopping list`} author={author}>
      {pages.map((page, pageIndex) => (
        <Page key={page.key} size={size} style={styles.page}>
          {pageIndex === 0 ? (
            <View>
              <Text style={styles.eyebrow}>Shopping list</Text>
              <Text style={styles.title}>{pdfText(title)}</Text>
              {subtitle ? (
                <Text style={styles.subtitle}>{pdfText(subtitle)}</Text>
              ) : null}
              <View style={styles.rule} />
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
                    <View
                      style={[
                        styles.box,
                        {
                          width: metrics.box,
                          height: metrics.box,
                          borderWidth: metrics.box > 9 ? 1.2 : 1,
                          marginTop:
                            (metrics.text * SHOPPING_PDF_LINE_HEIGHT -
                              metrics.box) /
                            2,
                        },
                      ]}
                    />
                    <View style={styles.body}>
                      <View style={styles.line}>
                        <Text style={[styles.label, textSize]}>
                          {pdfText(row.label)}
                        </Text>
                        {row.total ? (
                          <Text style={[styles.total, textSize]}>
                            {pdfText(row.total)}
                          </Text>
                        ) : null}
                      </View>
                      {options.showDishes && shoppingDishList(row) ? (
                        <Text style={[styles.meta, metaSize]}>
                          {pdfText(shoppingDishList(row))}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </View>
          {pageIndex === pages.length - 1 && uncounted.length > 0 ? (
            <Text style={styles.note}>
              Not counted, with no recipe: {pdfText(uncounted.join(", "))}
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
