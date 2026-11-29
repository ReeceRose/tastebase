import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { MENU_SERIF_FAMILY } from "@/lib/pdf/menu-pdf-fonts";
import { PaperSize } from "@/lib/types";
import type { MenuCardProps } from "@/lib/types/menu-pdf-types";
import { formatClock, MENU_COURSE_PRINT_LABELS } from "@/lib/utils/menus";

const INK = "#1c1a17";
const MUTED = "#6f6a62";
const RULE = "#a39c90";
const CROWDED_DISH_COUNT = 13;

const styles = StyleSheet.create({
  page: {
    fontFamily: MENU_SERIF_FAMILY,
    color: INK,
    backgroundColor: "#ffffff",
    paddingVertical: 84,
    paddingHorizontal: 92,
    alignItems: "center",
  },
  outerFrame: {
    position: "absolute",
    top: 28,
    left: 28,
    right: 28,
    bottom: 28,
    borderWidth: 0.9,
    borderColor: INK,
  },
  innerFrame: {
    position: "absolute",
    top: 33,
    left: 33,
    right: 33,
    bottom: 33,
    borderWidth: 0.35,
    borderColor: RULE,
  },
  subtitle: {
    fontSize: 9.5,
    fontWeight: 600,
    letterSpacing: 3,
    textTransform: "uppercase",
    color: MUTED,
    marginBottom: 10,
  },
  title: { fontSize: 36, fontStyle: "italic", textAlign: "center" },
  date: { fontSize: 11.5, letterSpacing: 1.2, marginTop: 8, color: MUTED },
  ornament: { flexDirection: "row", alignItems: "center", gap: 8 },
  ornamentLine: { width: 44, borderBottomWidth: 0.5, borderBottomColor: RULE },
  diamond: {
    width: 4.5,
    height: 4.5,
    backgroundColor: INK,
    transform: "rotate(45deg)",
  },
  course: { alignItems: "center", width: "100%" },
  courseName: {
    fontSize: 10.5,
    fontWeight: 600,
    letterSpacing: 3.2,
    textTransform: "uppercase",
  },
  courseTime: { fontSize: 10, fontStyle: "italic", color: MUTED, marginTop: 2 },
  dish: { alignItems: "center", maxWidth: 360 },
  dishName: { fontSize: 15, fontWeight: 600, textAlign: "center" },
  dishDescription: {
    fontSize: 11.5,
    fontStyle: "italic",
    color: MUTED,
    textAlign: "center",
    lineHeight: 1.3,
    marginTop: 1,
  },
});

interface OrnamentProps {
  spacing: number;
}

function Ornament({ spacing }: OrnamentProps) {
  return (
    <View style={[styles.ornament, { marginVertical: spacing }]}>
      <View style={styles.ornamentLine} />
      <View style={styles.diamond} />
      <View style={styles.ornamentLine} />
    </View>
  );
}

export function MenuCardFineDining({
  menu,
  choices,
  dateLabel,
}: MenuCardProps) {
  const courses = menu.courses.filter((course) => course.dishes.length > 0);
  const dishCount = courses.reduce(
    (sum, course) => sum + course.dishes.length,
    0,
  );
  const crowded = dishCount >= CROWDED_DISH_COUNT;
  const courseGap = crowded ? 14 : 24;
  const dishGap = crowded ? 5 : 9;

  return (
    <Document title={menu.title} author={menu.ownerName}>
      <Page
        size={choices.paper === PaperSize.A4 ? "A4" : "LETTER"}
        style={[
          styles.page,
          { justifyContent: crowded ? "flex-start" : "center" },
        ]}
      >
        <View fixed style={styles.outerFrame} />
        <View fixed style={styles.innerFrame} />
        {choices.subtitle ? (
          <Text style={styles.subtitle}>{choices.subtitle}</Text>
        ) : null}
        <Text style={styles.title}>{menu.title}</Text>
        <Text style={styles.date}>{dateLabel}</Text>
        <Ornament spacing={crowded ? 16 : 26} />
        {courses.map((course, index) => (
          <View
            key={course.id}
            wrap={false}
            style={[styles.course, { marginTop: index === 0 ? 0 : courseGap }]}
          >
            <Text style={styles.courseName}>
              {course.label ?? MENU_COURSE_PRINT_LABELS[course.kind]}
            </Text>
            {choices.showTimes && course.serveTime ? (
              <Text style={styles.courseTime}>
                {formatClock(course.serveTime)}
              </Text>
            ) : null}
            {course.dishes.map((dish, dishIndex) => (
              <View
                key={dish.id}
                style={[
                  styles.dish,
                  { marginTop: dishIndex === 0 ? dishGap + 2 : dishGap },
                ]}
              >
                <Text style={styles.dishName}>{dish.title}</Text>
                {choices.showDescriptions && dish.description ? (
                  <Text style={styles.dishDescription}>{dish.description}</Text>
                ) : null}
              </View>
            ))}
          </View>
        ))}
        <Ornament spacing={crowded ? 16 : 26} />
      </Page>
    </Document>
  );
}
