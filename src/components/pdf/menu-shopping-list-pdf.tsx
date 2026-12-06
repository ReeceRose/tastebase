import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { PDF_INK, PDF_INK_MUTED } from "@/lib/pdf/recipe-pdf-colours";
import { PDF_FONT_FAMILY } from "@/lib/pdf/recipe-pdf-fonts";
import { pdfText } from "@/lib/pdf/recipe-pdf-text";
import { PaperSize } from "@/lib/types";
import type { MenuShoppingPdfProps } from "@/lib/types/menu-pdf-types";
import type { ShoppingRow } from "@/lib/types/shopping-list-types";

const styles = StyleSheet.create({
  page: {
    fontFamily: PDF_FONT_FAMILY,
    color: PDF_INK,
    backgroundColor: "#ffffff",
    paddingTop: 40,
    paddingBottom: 48,
    paddingHorizontal: 44,
    fontSize: 10.5,
  },
  eyebrow: { fontSize: 10, fontWeight: 700, color: PDF_INK_MUTED },
  title: { fontSize: 24, fontWeight: 800, marginTop: 2 },
  date: {
    fontSize: 11,
    fontWeight: 700,
    marginTop: 4,
    paddingBottom: 10,
    marginBottom: 4,
    borderBottomWidth: 2,
    borderBottomColor: PDF_INK,
  },
  row: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 5,
    borderBottomWidth: 0.5,
    borderBottomColor: "#c9ccc4",
  },
  box: {
    width: 11,
    height: 11,
    borderWidth: 1.2,
    borderColor: PDF_INK,
    marginTop: 1,
  },
  body: { flex: 1 },
  line: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  label: { fontWeight: 700, flexShrink: 1 },
  total: { fontWeight: 700, textAlign: "right", maxWidth: "45%" },
  meta: { fontSize: 9, color: PDF_INK_MUTED, marginTop: 1 },
  empty: { color: PDF_INK_MUTED, marginTop: 8 },
  note: { fontSize: 9.5, color: PDF_INK_MUTED, marginTop: 14 },
  pageNumber: {
    position: "absolute",
    bottom: 22,
    right: 44,
    fontSize: 9,
    color: PDF_INK_MUTED,
  },
});

function dishList(row: ShoppingRow): string {
  return [...new Set(row.parts.map((part) => part.dishTitle))].join(", ");
}

export function MenuShoppingListPdf({
  menu,
  list,
  uncounted,
  dateLabel,
  paper,
}: MenuShoppingPdfProps) {
  return (
    <Document title={`${menu.title} shopping list`} author={menu.ownerName}>
      <Page size={paper === PaperSize.A4 ? "A4" : "LETTER"} style={styles.page}>
        <Text style={styles.eyebrow}>Shopping list</Text>
        <Text style={styles.title}>{pdfText(menu.title)}</Text>
        <Text style={styles.date}>{dateLabel}</Text>
        {list.rows.length === 0 ? (
          <Text style={styles.empty}>
            Nothing to buy yet. Add dishes with recipes to the menu.
          </Text>
        ) : null}
        {list.rows.map((row) => (
          <View key={row.key} style={styles.row} wrap={false}>
            <View style={styles.box} />
            <View style={styles.body}>
              <View style={styles.line}>
                <Text style={styles.label}>{pdfText(row.label)}</Text>
                {row.total ? (
                  <Text style={styles.total}>{pdfText(row.total)}</Text>
                ) : null}
              </View>
              <Text style={styles.meta}>{pdfText(dishList(row))}</Text>
            </View>
          </View>
        ))}
        {uncounted.length > 0 ? (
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
    </Document>
  );
}
