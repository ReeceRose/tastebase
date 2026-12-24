import type {
  MenuCourseKind,
  MenuPdfKind,
  MenuPrintTheme,
  RecipeSwatch,
} from "@/lib/types";
import type { ShoppingListEdits } from "@/lib/types/shopping-list-types";
import type { ShoppingPdfChoices } from "@/lib/types/shopping-pdf-types";

export interface MenuSummary {
  id: string;
  slug: string;
  title: string;
  eventDate: string;
  swatch: RecipeSwatch;
  guestCount: number | null;
  dishCount: number;
  previewTitles: string[];
  isPublic: boolean;
  isOwner: boolean;
  ownerName: string;
}

// A menu found by the search bar
export interface MenuSearchMatch {
  id: string;
  slug: string;
  title: string;
  eventDate: string;
  swatch: RecipeSwatch;
  ownerId: string;
  ownerName: string;
  titleMatch: boolean;
  // The dish that matched, when the menu's own name didn't
  matchedDish: string | null;
}

// An upcoming menu a recipe can join from its own page
export interface RecipeMenuOption {
  id: string;
  slug: string;
  title: string;
  eventDate: string;
  swatch: RecipeSwatch;
  coursesWithRecipe: MenuCourseKind[];
}

export interface RecipeMenuOptionsResult {
  menus: RecipeMenuOption[];
  error: string | null;
}

export interface MenusResult {
  menus: MenuSummary[];
  error: string | null;
}

export interface MenuStep {
  number: number;
  text: string;
}

export interface MenuDish {
  id: string;
  courseId: string;
  recipeId: string | null;
  // null when the recipe was deleted or the viewer can't see it
  recipeSlug: string | null;
  recipeServings: number | null;
  swatch: RecipeSwatch;
  title: string;
  description: string | null;
  servings: number | null;
  steps: MenuStep[];
}

export interface MenuCourse {
  id: string;
  kind: MenuCourseKind;
  label: string | null;
  serveTime: string | null;
  dishes: MenuDish[];
}

export type MenuCourseNaming = Pick<MenuCourse, "kind" | "label">;

export interface MenuTask {
  id: string;
  itemId: string | null;
  label: string;
  dayOffset: number;
  time: string | null;
  durationMinutes: number | null;
  stepNumbers: number[];
  // The linked steps no longer read the way they did when picked
  stepsChanged: boolean;
  done: boolean;
}

export interface MenuDetail {
  id: string;
  slug: string;
  title: string;
  eventDate: string;
  guestCount: number | null;
  notes: string | null;
  swatch: RecipeSwatch;
  storedSwatch: RecipeSwatch | null;
  isPublic: boolean;
  printTheme: MenuPrintTheme;
  printSubtitle: string | null;
  shoppingEdits: ShoppingListEdits;
  isOwner: boolean;
  ownerName: string;
  courses: MenuCourse[];
  tasks: MenuTask[];
}

export interface MenuDetailsInput {
  title: string;
  eventDate: string;
  guestCount: number | null;
  notes: string | null;
  swatch: RecipeSwatch | null;
  isPublic: boolean;
}

export type MenuDetailsChanges = Partial<MenuDetailsInput>;

export interface MenuItemInput {
  id: string | null;
  courseId: string;
  recipeId: string | null;
  title: string;
  description: string | null;
  servings: number | null;
}

export interface MenuTaskInput {
  id: string | null;
  itemId: string | null;
  label: string;
  dayOffset: number;
  time: string | null;
  durationMinutes: number | null;
  stepNumbers: number[];
}

export interface MenuPrintSettingsInput {
  printTheme: MenuPrintTheme;
  printSubtitle: string | null;
}

export interface MenuPdfChoices extends ShoppingPdfChoices {
  kind: MenuPdfKind;
  theme: MenuPrintTheme;
  subtitle: string;
  showDescriptions: boolean;
  showTimes: boolean;
  pagePerCourse: boolean;
}

// A dish's steps that no task covers yet
export interface MenuStepGap {
  dishId: string;
  title: string;
  missing: number[];
  planned: boolean;
}

export interface MenuTimelineDay {
  dayOffset: number;
  date: string;
  tasks: MenuTask[];
  serveMarkers: MenuServeMarker[];
}

export interface MenuServeMarker {
  courseId: string;
  time: string;
  label: string;
}
