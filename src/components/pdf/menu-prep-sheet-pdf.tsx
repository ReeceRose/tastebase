import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { PDF_INK, PDF_INK_MUTED } from "@/lib/pdf/recipe-pdf-colours";
import { PDF_FONT_FAMILY } from "@/lib/pdf/recipe-pdf-fonts";
import { PaperSize } from "@/lib/types";
import type { MenuCardProps } from "@/lib/types/menu-pdf-types";
import type { MenuDish, MenuTask } from "@/lib/types/menu-types";
import {
  buildTimeline,
  dayOffsetLabel,
  formatClock,
  formatDuration,
  formatMenuDate,
  formatStepNumbers,
  menuDishes,
} from "@/lib/utils/menus";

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
  date: { fontSize: 11, fontWeight: 700, marginTop: 4, marginBottom: 18 },
  day: { marginBottom: 16 },
  dayHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 2,
    borderBottomColor: PDF_INK,
    paddingBottom: 3,
    marginBottom: 6,
  },
  dayName: { fontSize: 14, fontWeight: 800 },
  dayOffset: { fontSize: 11, fontWeight: 700, color: PDF_INK_MUTED },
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
  boxDone: { backgroundColor: PDF_INK },
  time: { width: 52, fontWeight: 700 },
  body: { flex: 1 },
  label: { fontWeight: 700 },
  meta: { fontSize: 9.5, color: PDF_INK_MUTED, marginTop: 1 },
  step: { fontSize: 9, color: PDF_INK_MUTED, marginTop: 2 },
  serve: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 5,
    paddingLeft: 19,
    backgroundColor: "#eef0ea",
    marginVertical: 2,
  },
  serveText: { fontWeight: 800 },
  empty: { color: PDF_INK_MUTED, marginTop: 8 },
  pageNumber: {
    position: "absolute",
    bottom: 22,
    right: 44,
    fontSize: 9,
    color: PDF_INK_MUTED,
  },
});

function taskMeta(task: MenuTask, dish: MenuDish | null): string {
  return [
    dish?.title,
    task.stepNumbers.length > 0 ? formatStepNumbers(task.stepNumbers) : null,
    task.durationMinutes ? formatDuration(task.durationMinutes) : null,
    task.stepsChanged ? "recipe changed, check the steps" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

interface TaskRowProps {
  task: MenuTask;
  dish: MenuDish | null;
}

function TaskRow({ task, dish }: TaskRowProps) {
  const meta = taskMeta(task, dish);
  const steps = dish
    ? dish.steps.filter((step) => task.stepNumbers.includes(step.number))
    : [];
  return (
    <View style={styles.row} wrap={false}>
      <View style={task.done ? [styles.box, styles.boxDone] : styles.box} />
      <Text style={styles.time}>
        {task.time ? formatClock(task.time) : "Any time"}
      </Text>
      <View style={styles.body}>
        <Text style={styles.label}>{task.label}</Text>
        {meta ? <Text style={styles.meta}>{meta}</Text> : null}
        {steps.map((step) => (
          <Text key={step.number} style={styles.step}>
            {step.number}. {step.text}
          </Text>
        ))}
      </View>
    </View>
  );
}

export function MenuPrepSheetPdf({ menu, choices, dateLabel }: MenuCardProps) {
  const dishes = new Map(
    menuDishes(menu.courses).map((dish) => [dish.id, dish]),
  );
  const days = buildTimeline(menu.eventDate, menu.courses, menu.tasks);

  return (
    <Document title={`${menu.title} prep plan`} author={menu.ownerName}>
      <Page
        size={choices.paper === PaperSize.A4 ? "A4" : "LETTER"}
        style={styles.page}
      >
        <Text style={styles.eyebrow}>Prep plan</Text>
        <Text style={styles.title}>{menu.title}</Text>
        <Text style={styles.date}>{dateLabel}</Text>
        {menu.tasks.length === 0 ? (
          <Text style={styles.empty}>No tasks planned yet.</Text>
        ) : null}
        {days.map((day) => {
          const entries = [
            ...day.tasks.map((task) => ({
              time: task.time,
              task,
              serve: null,
            })),
            ...day.serveMarkers.map((serve) => ({
              time: serve.time,
              task: null,
              serve,
            })),
          ].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
          if (entries.length === 0) return null;
          return (
            <View key={day.dayOffset} style={styles.day}>
              <View style={styles.dayHeading} wrap={false}>
                <Text style={styles.dayName}>{formatMenuDate(day.date)}</Text>
                <Text style={styles.dayOffset}>
                  {dayOffsetLabel(day.dayOffset)}
                </Text>
              </View>
              {entries.map((entry) =>
                entry.task ? (
                  <TaskRow
                    key={entry.task.id}
                    task={entry.task}
                    dish={
                      entry.task.itemId
                        ? (dishes.get(entry.task.itemId) ?? null)
                        : null
                    }
                  />
                ) : entry.serve ? (
                  <View
                    key={entry.serve.courseId}
                    style={styles.serve}
                    wrap={false}
                  >
                    <Text style={[styles.time, styles.serveText]}>
                      {formatClock(entry.serve.time)}
                    </Text>
                    <Text style={styles.serveText}>
                      {entry.serve.label} served
                    </Text>
                  </View>
                ) : null,
              )}
            </View>
          );
        })}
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
