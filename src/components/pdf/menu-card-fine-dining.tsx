import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { MENU_SERIF_FAMILY } from "@/lib/pdf/menu-pdf-fonts";
import { PaperSize } from "@/lib/types";
import type { MenuCardProps } from "@/lib/types/menu-pdf-types";
import type { MenuCourse } from "@/lib/types/menu-types";
import {
  formatClock,
  MENU_COURSE_PRINT_LABELS,
  splitMenuPages,
} from "@/lib/utils/menus";

const INK = "#1c1a17";
const MUTED = "#6f6a62";
const RULE = "#a39c90";
const PAGE_HEIGHTS = { [PaperSize.A4]: 842, [PaperSize.LETTER]: 792 };
const PAGE_PADDING = 84;
const DESCRIPTION_CHARS_PER_LINE = 72;

interface Spacing {
  course: number;
  dish: number;
  ornament: number;
}

const ROOMY: Spacing = { course: 24, dish: 9, ornament: 26 };
const COMPACT: Spacing = { course: 14, dish: 5, ornament: 16 };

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

function estimateHeight(
  { menu, choices }: MenuCardProps,
  courses: MenuCourse[],
  spacing: Spacing,
) {
  const ornament = spacing.ornament * 2 + 6;
  let height = 36 * 1.2 + 8 + 11.5 * 1.2 + ornament * 2;
  if (choices.subtitle) height += 9.5 * 1.2 + 10;
  courses.forEach((course, index) => {
    height += 10.5 * 1.2 + (index === 0 ? 0 : spacing.course);
    if (choices.showTimes && course.serveTime) height += 2 + 10 * 1.2;
    height += 2;
    for (const dish of course.dishes) {
      height += spacing.dish + 15 * 1.2;
      if (choices.showDescriptions && dish.description) {
        const lines = Math.ceil(
          dish.description.length / DESCRIPTION_CHARS_PER_LINE,
        );
        height += 1 + lines * 11.5 * 1.3;
      }
    }
  });
  return menu.title.length > 28 ? height + 36 * 1.2 : height;
}

interface FineDiningPageProps extends MenuCardProps {
  courses: MenuCourse[];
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

function FineDiningPage(props: FineDiningPageProps) {
  const { menu, choices, dateLabel, courses } = props;
  const available = PAGE_HEIGHTS[choices.paper] - PAGE_PADDING * 2;
  const crowded = estimateHeight(props, courses, ROOMY) > available;
  const spacing = crowded ? COMPACT : ROOMY;
  const overflows =
    crowded && estimateHeight(props, courses, COMPACT) > available;

  return (
    <Page
      size={choices.paper === PaperSize.A4 ? "A4" : "LETTER"}
      style={[
        styles.page,
        { justifyContent: overflows ? "flex-start" : "center" },
      ]}
    >
      <View fixed style={styles.outerFrame} />
      <View fixed style={styles.innerFrame} />
      {choices.subtitle ? (
        <Text style={styles.subtitle}>{choices.subtitle}</Text>
      ) : null}
      <Text style={styles.title}>{menu.title}</Text>
      <Text style={styles.date}>{dateLabel}</Text>
      <Ornament spacing={spacing.ornament} />
      {courses.map((course, index) => (
        <View
          key={course.id}
          wrap={false}
          style={[
            styles.course,
            { marginTop: index === 0 ? 0 : spacing.course },
          ]}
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
                {
                  marginTop: dishIndex === 0 ? spacing.dish + 2 : spacing.dish,
                },
              ]}
            >
              <Text style={styles.dishName}>{dish.title}</Text>
              {choices.showDescriptions && dish.description ? (
                <Text style={styles.dishDescription}>{dish.description}</Text>
              ) : null}
            </View>
          ))}
          {index === courses.length - 1 ? (
            <Ornament spacing={spacing.ornament} />
          ) : null}
        </View>
      ))}
    </Page>
  );
}

export function MenuCardFineDining(props: MenuCardProps) {
  const { menu, choices } = props;
  const courses = menu.courses.filter((course) => course.dishes.length > 0);
  const pages = splitMenuPages(courses, choices.pagePerCourse);

  return (
    <Document title={menu.title} author={menu.ownerName}>
      {pages.map((pageCourses) => (
        <FineDiningPage
          key={pageCourses[0]?.id ?? "empty"}
          {...props}
          courses={pageCourses}
        />
      ))}
    </Document>
  );
}
