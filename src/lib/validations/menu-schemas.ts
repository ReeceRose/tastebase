import { z } from "zod";
import {
  MenuCourseKind,
  MenuPdfKind,
  MenuPrintTheme,
  PaperSize,
  RecipeSwatch,
  ShoppingPdfSize,
  ShoppingPdfStyle,
} from "@/lib/types";
import {
  MENU_DISH_DESCRIPTION_MAX,
  MENU_DISH_TITLE_MAX,
  MENU_EARLIEST_DAY_OFFSET,
  MENU_GUESTS_MAX,
  MENU_NOTES_MAX,
  MENU_SUBTITLE_MAX,
  MENU_TASK_LABEL_MAX,
  MENU_TITLE_MAX,
} from "@/lib/utils/menus";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .nullable()
    .transform((value) => (value ? value : null));

const clockTime = z
  .string()
  .regex(CLOCK, "Pick a time")
  .nullable()
  .or(z.literal("").transform(() => null));

export const menuDetailsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give the menu a name")
    .max(MENU_TITLE_MAX, `Names must be ${MENU_TITLE_MAX} characters or less`),
  eventDate: z
    .string()
    .regex(ISO_DAY, "Pick a date")
    .refine((value) => !Number.isNaN(Date.parse(value)), "Pick a date"),
  guestCount: z.number().int().min(1).max(MENU_GUESTS_MAX).nullable(),
  notes: optionalText(
    MENU_NOTES_MAX,
    `Notes must be ${MENU_NOTES_MAX} characters or less`,
  ),
  swatch: z.enum(RecipeSwatch).nullable(),
  isPublic: z.boolean(),
});

export const menuCourseKindSchema = z.enum(MenuCourseKind);
export const menuServeTimeSchema = clockTime;

export const menuItemSchema = z.object({
  id: z.string().min(1).nullable(),
  courseId: z.string().min(1),
  recipeId: z.string().min(1).nullable(),
  title: z
    .string()
    .trim()
    .min(1, "Name the dish")
    .max(
      MENU_DISH_TITLE_MAX,
      `Dish names must be ${MENU_DISH_TITLE_MAX} characters or less`,
    ),
  description: optionalText(
    MENU_DISH_DESCRIPTION_MAX,
    `Keep the menu line under ${MENU_DISH_DESCRIPTION_MAX} characters`,
  ),
  servings: z.number().int().min(1).max(MENU_GUESTS_MAX).nullable(),
});

export const menuTaskSchema = z.object({
  id: z.string().min(1).nullable(),
  itemId: z.string().min(1).nullable(),
  label: z
    .string()
    .trim()
    .min(1, "Say what needs doing")
    .max(
      MENU_TASK_LABEL_MAX,
      `Tasks must be ${MENU_TASK_LABEL_MAX} characters or less`,
    ),
  dayOffset: z.number().int().min(MENU_EARLIEST_DAY_OFFSET).max(0),
  time: clockTime,
  durationMinutes: z.number().int().min(1).max(4320).nullable(),
  stepNumbers: z.array(z.number().int().min(1)).max(100),
});

export const menuPrintSettingsSchema = z.object({
  printTheme: z.enum(MenuPrintTheme),
  printSubtitle: optionalText(
    MENU_SUBTITLE_MAX,
    `Keep the subtitle under ${MENU_SUBTITLE_MAX} characters`,
  ),
});

export const menuPdfQuerySchema = z.object({
  kind: z.enum(MenuPdfKind).default(MenuPdfKind.MENU),
  theme: z.enum(MenuPrintTheme).default(MenuPrintTheme.FINE_DINING),
  subtitle: z.string().trim().max(MENU_SUBTITLE_MAX).default(""),
  descriptions: z.stringbool().default(true),
  times: z.stringbool().default(false),
  perCourse: z.stringbool().default(false),
  paper: z.enum(PaperSize).default(PaperSize.LETTER),
  style: z.enum(ShoppingPdfStyle).default(ShoppingPdfStyle.STANDARD),
  size: z.enum(ShoppingPdfSize).default(ShoppingPdfSize.SMALL),
  columns: z.coerce.number().int().min(1).max(2).default(2),
  dishes: z.stringbool().default(true),
  download: z.stringbool().default(false),
});

const shoppingKey = z.string().trim().min(1).max(200);

export const shoppingListEditsSchema = z.object({
  merges: z
    .record(shoppingKey, shoppingKey)
    .refine((merges) => Object.keys(merges).length <= 500),
  removed: z.array(shoppingKey).max(500),
});
