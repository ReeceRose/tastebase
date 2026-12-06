import { MenuCourseKind, MenuPrintTheme } from "@/lib/types";
import type {
  MenuCourse,
  MenuCourseNaming,
  MenuDish,
  MenuStepGap,
  MenuTask,
  MenuTimelineDay,
} from "@/lib/types/menu-types";

export const MENU_TITLE_MAX = 80;
export const MENU_NOTES_MAX = 2000;
export const MENU_DISH_TITLE_MAX = 120;
export const MENU_DISH_DESCRIPTION_MAX = 160;
export const MENU_TASK_LABEL_MAX = 120;
export const MENU_SUBTITLE_MAX = 80;
export const MENU_GUESTS_MAX = 500;
export const MENU_DISHES_PER_COURSE_MAX = 30;
export const MENU_TASKS_MAX = 200;
export const MENU_EARLIEST_DAY_OFFSET = -14;
export const MENU_STEP_SNAPSHOT_LENGTH = 120;

export const MENU_COURSE_ORDER: MenuCourseKind[] = [
  MenuCourseKind.APPETIZER,
  MenuCourseKind.SOUP_SALAD,
  MenuCourseKind.MAIN,
  MenuCourseKind.SIDE,
  MenuCourseKind.DESSERT,
  MenuCourseKind.DRINK,
  MenuCourseKind.OTHER,
];

export const MENU_COURSE_LABELS: Record<MenuCourseKind, string> = {
  [MenuCourseKind.APPETIZER]: "Appetizers",
  [MenuCourseKind.SOUP_SALAD]: "Soup and salad",
  [MenuCourseKind.MAIN]: "Mains",
  [MenuCourseKind.SIDE]: "Sides",
  [MenuCourseKind.DESSERT]: "Dessert",
  [MenuCourseKind.DRINK]: "Drinks",
  [MenuCourseKind.OTHER]: "Everything else",
};

// What a course is called on a printed fine dining menu
export const MENU_COURSE_PRINT_LABELS: Record<MenuCourseKind, string> = {
  [MenuCourseKind.APPETIZER]: "To begin",
  [MenuCourseKind.SOUP_SALAD]: "Soup & salad",
  [MenuCourseKind.MAIN]: "Main course",
  [MenuCourseKind.SIDE]: "Accompaniments",
  [MenuCourseKind.DESSERT]: "Dessert",
  [MenuCourseKind.DRINK]: "To drink",
  [MenuCourseKind.OTHER]: "Also",
};

export const MENU_THEME_LABELS: Record<MenuPrintTheme, string> = {
  [MenuPrintTheme.FINE_DINING]: "Fine dining",
  [MenuPrintTheme.MARKET]: "Market",
};

export function courseLabel(course: MenuCourseNaming): string {
  return course.label ?? MENU_COURSE_LABELS[course.kind];
}

export function courseSortOrder(kind: MenuCourseKind): number {
  return MENU_COURSE_ORDER.indexOf(kind);
}

function dayAtNoon(isoDay: string): Date {
  return new Date(`${isoDay}T12:00:00Z`);
}

export function shiftDay(isoDay: string, offset: number): string {
  const date = dayAtNoon(isoDay);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function formatMenuDate(isoDay: string): string {
  return dayAtNoon(isoDay).toLocaleDateString("en-CA", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatShortMenuDate(isoDay: string): string {
  return dayAtNoon(isoDay).toLocaleDateString("en-CA", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function daysBetween(fromDay: string, toDay: string): number {
  const ms = dayAtNoon(toDay).getTime() - dayAtNoon(fromDay).getTime();
  return Math.round(ms / 86_400_000);
}

export function formatCountdown(eventDate: string, today: string): string {
  const days = daysBetween(today, eventDate);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days > 1) return `In ${days} days`;
  if (days === -1) return "Yesterday";
  return `${-days} days ago`;
}

export function formatClock(time: string): string {
  const [hourText, minute] = time.split(":");
  const hour = parseInt(hourText, 10);
  const suffix = hour >= 12 ? "pm" : "am";
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  return `${twelve}:${minute} ${suffix}`;
}

export function dayOffsetLabel(offset: number): string {
  if (offset === 0) return "On the day";
  if (offset === -1) return "Day before";
  return `${-offset} days before`;
}

export function formatStepNumbers(numbers: number[]): string {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b);
  if (sorted.length === 0) return "";
  const ranges: string[] = [];
  let start = sorted[0];
  let previous = sorted[0];
  for (const number of [...sorted.slice(1), Number.NaN]) {
    if (number === previous + 1) {
      previous = number;
      continue;
    }
    ranges.push(start === previous ? `${start}` : `${start}–${previous}`);
    start = number;
    previous = number;
  }
  return `${sorted.length === 1 ? "step" : "steps"} ${ranges.join(", ")}`;
}

export function snapshotStep(text: string): string {
  return text.trim().replace(/\s+/g, " ").slice(0, MENU_STEP_SNAPSHOT_LENGTH);
}

export function stepsHaveChanged(
  stepNumbers: number[],
  snapshot: string[] | null,
  steps: { number: number; text: string }[],
): boolean {
  if (stepNumbers.length === 0 || !snapshot) return false;
  return stepNumbers.some((number, index) => {
    const step = steps.find((item) => item.number === number);
    return !step || snapshotStep(step.text) !== snapshot[index];
  });
}

export function menuDishes(courses: MenuCourse[]): MenuDish[] {
  return courses.flatMap((course) => course.dishes);
}

export function splitMenuPages(
  courses: MenuCourse[],
  pagePerCourse: boolean,
): MenuCourse[][] {
  if (!pagePerCourse || courses.length === 0) return [courses];
  return courses.map((course) => [course]);
}

export function stepGaps(
  courses: MenuCourse[],
  tasks: MenuTask[],
): MenuStepGap[] {
  return menuDishes(courses).flatMap((dish) => {
    if (dish.steps.length === 0) return [];
    const dishTasks = tasks.filter((task) => task.itemId === dish.id);
    const covered = new Set(dishTasks.flatMap((task) => task.stepNumbers));
    const missing = dish.steps
      .map((step) => step.number)
      .filter((number) => !covered.has(number));
    if (missing.length === 0) return [];
    return [
      {
        dishId: dish.id,
        title: dish.title,
        missing,
        planned: dishTasks.length > 0,
      },
    ];
  });
}

function compareTasks(a: MenuTask, b: MenuTask): number {
  if (a.time === b.time) return 0;
  if (a.time === null) return -1;
  if (b.time === null) return 1;
  return a.time.localeCompare(b.time);
}

export function buildTimeline(
  eventDate: string,
  courses: MenuCourse[],
  tasks: MenuTask[],
): MenuTimelineDay[] {
  const offsets = new Set([0, ...tasks.map((task) => task.dayOffset)]);
  return [...offsets]
    .sort((a, b) => a - b)
    .map((dayOffset) => ({
      dayOffset,
      date: shiftDay(eventDate, dayOffset),
      tasks: tasks
        .filter((task) => task.dayOffset === dayOffset)
        .sort(compareTasks),
      serveMarkers:
        dayOffset === 0
          ? courses
              .flatMap((course) =>
                course.serveTime
                  ? [
                      {
                        courseId: course.id,
                        time: course.serveTime,
                        label: courseLabel(course),
                      },
                    ]
                  : [],
              )
              .sort((a, b) => a.time.localeCompare(b.time))
          : [],
    }));
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}
