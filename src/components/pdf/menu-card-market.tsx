import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import {
  PDF_INK,
  PDF_INK_MUTED,
  PDF_SWATCH_COLOURS,
} from "@/lib/pdf/recipe-pdf-colours";
import { PDF_FONT_FAMILY } from "@/lib/pdf/recipe-pdf-fonts";
import { PaperSize } from "@/lib/types";
import type { MenuCardProps } from "@/lib/types/menu-pdf-types";
import { courseLabel, formatClock, splitMenuPages } from "@/lib/utils/menus";

const styles = StyleSheet.create({
  page: {
    fontFamily: PDF_FONT_FAMILY,
    color: PDF_INK,
    backgroundColor: "#ffffff",
    padding: 40,
  },
  hero: { borderRadius: 22, padding: 28, marginBottom: 26 },
  subtitle: { fontSize: 11, fontWeight: 700, marginBottom: 6, opacity: 0.85 },
  title: {
    fontSize: 34,
    fontWeight: 800,
    lineHeight: 1.05,
    letterSpacing: -0.8,
  },
  date: { fontSize: 12, fontWeight: 700, marginTop: 10, opacity: 0.85 },
  course: { marginBottom: 20, paddingHorizontal: 8 },
  courseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    borderBottomWidth: 2,
    borderBottomColor: PDF_INK,
    paddingBottom: 4,
    marginBottom: 8,
  },
  courseName: { fontSize: 16, fontWeight: 800, letterSpacing: -0.3 },
  courseTime: { fontSize: 11, fontWeight: 700, color: PDF_INK_MUTED },
  dish: { marginBottom: 7 },
  dishName: { fontSize: 13, fontWeight: 700 },
  dishDescription: { fontSize: 10.5, color: PDF_INK_MUTED, marginTop: 1 },
});

export function MenuCardMarket({ menu, choices, dateLabel }: MenuCardProps) {
  const colours = PDF_SWATCH_COLOURS[menu.swatch];
  const courses = menu.courses.filter((course) => course.dishes.length > 0);
  const pages = splitMenuPages(courses, choices.pagePerCourse);

  return (
    <Document title={menu.title} author={menu.ownerName}>
      {pages.map((pageCourses) => (
        <Page
          key={pageCourses[0]?.id ?? "empty"}
          size={choices.paper === PaperSize.A4 ? "A4" : "LETTER"}
          style={styles.page}
        >
          <View
            style={[
              styles.hero,
              { backgroundColor: colours.bg, color: colours.fg },
            ]}
          >
            {choices.subtitle ? (
              <Text style={styles.subtitle}>{choices.subtitle}</Text>
            ) : null}
            <Text style={styles.title}>{menu.title}</Text>
            <Text style={styles.date}>{dateLabel}</Text>
          </View>
          {pageCourses.map((course) => (
            <View key={course.id} style={styles.course} wrap={false}>
              <View style={styles.courseHeader}>
                <Text style={styles.courseName}>{courseLabel(course)}</Text>
                {choices.showTimes && course.serveTime ? (
                  <Text style={styles.courseTime}>
                    {formatClock(course.serveTime)}
                  </Text>
                ) : null}
              </View>
              {course.dishes.map((dish) => (
                <View key={dish.id} style={styles.dish}>
                  <Text style={styles.dishName}>{dish.title}</Text>
                  {choices.showDescriptions && dish.description ? (
                    <Text style={styles.dishDescription}>
                      {dish.description}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          ))}
        </Page>
      ))}
    </Document>
  );
}
