"use server";

import { and, asc, eq, gte, inArray } from "drizzle-orm";
import { db } from "@/db";
import { menuCourses, menuItems, menus } from "@/db/schema.menus";
import { recipes } from "@/db/schema.recipes";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import { visibleTo } from "@/lib/search/recipe-summaries";
import { getAuthenticatedUser } from "@/lib/server-actions/base";
import {
  addMenuCourse,
  saveMenuItem,
} from "@/lib/server-actions/menu-item-actions";
import type { ServerActionResult } from "@/lib/server-actions/utils";
import type { MenuCourseKind } from "@/lib/types";
import type { RecipeMenuOptionsResult } from "@/lib/types/menu-types";
import { isNextRedirectError } from "@/lib/utils";
import { MENU_COURSE_LABELS, MENU_DISH_TITLE_MAX } from "@/lib/utils/menus";
import { getRequestTimeZone } from "@/lib/utils/request-time-zone";
import { resolveSwatch } from "@/lib/utils/swatches";
import { dayKeyIn } from "@/lib/utils/time-zone";
import { menuCourseKindSchema } from "@/lib/validations/menu-schemas";

const logger = createOperationLogger("recipe-menu-actions");

// The person's own menus from today on, soonest first
export async function getRecipeMenuOptions(
  recipeId: string,
): Promise<RecipeMenuOptionsResult> {
  try {
    const user = await getAuthenticatedUser();
    const today = dayKeyIn(new Date(), await getRequestTimeZone());
    const rows = await db
      .select({
        id: menus.id,
        slug: menus.slug,
        title: menus.title,
        eventDate: menus.eventDate,
        swatch: menus.swatch,
      })
      .from(menus)
      .where(and(eq(menus.userId, user.id), gte(menus.eventDate, today)))
      .orderBy(asc(menus.eventDate), asc(menus.title));
    if (rows.length === 0) return { menus: [], error: null };

    const placed = await db
      .select({ menuId: menuItems.menuId, kind: menuCourses.kind })
      .from(menuItems)
      .innerJoin(menuCourses, eq(menuItems.courseId, menuCourses.id))
      .where(
        and(
          eq(menuItems.recipeId, recipeId),
          inArray(
            menuItems.menuId,
            rows.map((row) => row.id),
          ),
        ),
      )
      .orderBy(asc(menuCourses.sortOrder));

    return {
      menus: rows.map((row) => ({
        ...row,
        swatch: resolveSwatch(row.id, row.swatch),
        coursesWithRecipe: [
          ...new Set(
            placed
              .filter((item) => item.menuId === row.id)
              .map((item) => item.kind),
          ),
        ],
      })),
      error: null,
    };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load menus for recipe", error, { recipeId });
    return { menus: [], error: "Your menus didn't load" };
  }
}

async function findCourseId(
  menuId: string,
  kind: MenuCourseKind,
): Promise<string | null> {
  const [course] = await db
    .select({ id: menuCourses.id })
    .from(menuCourses)
    .where(and(eq(menuCourses.menuId, menuId), eq(menuCourses.kind, kind)))
    .limit(1);
  return course?.id ?? null;
}

// Puts a recipe on a menu, starting the course if the menu doesn't have it yet
export async function addRecipeToMenu(
  recipeId: string,
  menuId: string,
  kind: MenuCourseKind,
): Promise<ServerActionResult<null>> {
  try {
    const user = await getAuthenticatedUser();
    const parsedKind = menuCourseKindSchema.safeParse(kind);
    if (!parsedKind.success) return { success: false, error: "Pick a course" };

    const [[menu], [recipe]] = await Promise.all([
      db
        .select({ id: menus.id, guestCount: menus.guestCount })
        .from(menus)
        .where(and(eq(menus.id, menuId), eq(menus.userId, user.id)))
        .limit(1),
      db
        .select({ title: recipes.title })
        .from(recipes)
        .where(and(eq(recipes.id, recipeId), visibleTo(user.id)))
        .limit(1),
    ]);
    if (!menu) {
      return { success: false, error: "That menu isn't yours to edit" };
    }
    if (!recipe) {
      return { success: false, error: "That recipe isn't available" };
    }

    let courseId = await findCourseId(menu.id, parsedKind.data);
    if (courseId) {
      const [already] = await db
        .select({ id: menuItems.id })
        .from(menuItems)
        .where(
          and(
            eq(menuItems.courseId, courseId),
            eq(menuItems.recipeId, recipeId),
          ),
        )
        .limit(1);
      if (already) {
        return {
          success: false,
          error: `It's already under ${MENU_COURSE_LABELS[parsedKind.data]}`,
        };
      }
    } else {
      const added = await addMenuCourse(menu.id, parsedKind.data);
      if (!added.success) return added;
      courseId = await findCourseId(menu.id, parsedKind.data);
    }
    if (!courseId) {
      return { success: false, error: "That course didn't save. Try again." };
    }

    return await saveMenuItem({
      id: null,
      courseId,
      recipeId,
      title: recipe.title.slice(0, MENU_DISH_TITLE_MAX),
      description: null,
      servings: menu.guestCount,
    });
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to add recipe to menu", error, {
      recipeId,
      menuId,
    });
    return {
      success: false,
      error: "That recipe didn't get added. Try again.",
    };
  }
}
