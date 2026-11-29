"use server";

import { and, count, eq, max } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/db";
import { menuCourses, menuItems, menuTasks } from "@/db/schema.menus";
import { recipes } from "@/db/schema.recipes";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import {
  findOwnedCourse,
  findOwnedItem,
  findOwnedMenu,
  touchMenu,
} from "@/lib/menus/menu-ownership";
import { visibleTo } from "@/lib/search/recipe-summaries";
import { getAuthenticatedUser } from "@/lib/server-actions/base";
import type { ServerActionResult } from "@/lib/server-actions/utils";
import type { MenuCourseKind } from "@/lib/types";
import type { MenuItemInput } from "@/lib/types/menu-types";
import { isNextRedirectError } from "@/lib/utils";
import { courseSortOrder, MENU_DISHES_PER_COURSE_MAX } from "@/lib/utils/menus";
import {
  menuCourseKindSchema,
  menuItemSchema,
  menuServeTimeSchema,
} from "@/lib/validations/menu-schemas";

const logger = createOperationLogger("menu-item-actions");

type Result = ServerActionResult<null>;

const ok: Result = { success: true, data: null };

function failed(error: string): Result {
  return { success: false, error };
}

export async function addMenuCourse(
  menuId: string,
  kind: MenuCourseKind,
): Promise<Result> {
  try {
    const user = await getAuthenticatedUser();
    const menu = await findOwnedMenu(menuId, user.id);
    if (!menu) return failed("That menu isn't yours to edit");
    const parsedKind = menuCourseKindSchema.safeParse(kind);
    if (!parsedKind.success) return failed("Pick a course");

    const [existing] = await db
      .select({ value: count() })
      .from(menuCourses)
      .where(
        and(
          eq(menuCourses.menuId, menu.id),
          eq(menuCourses.kind, parsedKind.data),
        ),
      );
    if ((existing?.value ?? 0) > 0) return failed("That course is already on");

    await db.insert(menuCourses).values({
      id: nanoid(),
      menuId: menu.id,
      kind: parsedKind.data,
      sortOrder: courseSortOrder(parsedKind.data),
    });
    await touchMenu(menu);
    return ok;
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to add course", error, { menuId, kind });
    return failed("That course didn't save. Try again.");
  }
}

export async function setCourseServeTime(
  courseId: string,
  time: string | null,
): Promise<Result> {
  try {
    const user = await getAuthenticatedUser();
    const course = await findOwnedCourse(courseId, user.id);
    if (!course) return failed("That course isn't yours to edit");
    const parsed = menuServeTimeSchema.safeParse(time);
    if (!parsed.success) return failed("Pick a time");
    await db
      .update(menuCourses)
      .set({ serveTime: parsed.data })
      .where(eq(menuCourses.id, course.id));
    await touchMenu({ id: course.menuId, slug: course.slug });
    return ok;
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to set serve time", error, { courseId });
    return failed("That time didn't save. Try again.");
  }
}

export async function removeMenuCourse(courseId: string): Promise<Result> {
  try {
    const user = await getAuthenticatedUser();
    const course = await findOwnedCourse(courseId, user.id);
    if (!course) return failed("That course isn't yours to edit");
    await db.delete(menuCourses).where(eq(menuCourses.id, course.id));
    await touchMenu({ id: course.menuId, slug: course.slug });
    return ok;
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to remove course", error, { courseId });
    return failed("That course didn't delete. Try again.");
  }
}

async function recipeTitleFor(
  recipeId: string,
  userId: string,
): Promise<string | null> {
  const [recipe] = await db
    .select({ title: recipes.title })
    .from(recipes)
    .where(and(eq(recipes.id, recipeId), visibleTo(userId)))
    .limit(1);
  return recipe?.title ?? null;
}

export async function saveMenuItem(input: MenuItemInput): Promise<Result> {
  try {
    const user = await getAuthenticatedUser();
    const parsed = menuItemSchema.safeParse(input);
    if (!parsed.success) {
      return failed(parsed.error.issues[0]?.message ?? "Check the dish");
    }
    const dish = parsed.data;
    const course = await findOwnedCourse(dish.courseId, user.id);
    if (!course) return failed("That course isn't yours to edit");
    const existing = dish.id ? await findOwnedItem(dish.id, user.id) : null;
    if (dish.id && (!existing || existing.menuId !== course.menuId)) {
      return failed("That dish doesn't exist any more");
    }

    const keepsRecipe = existing?.recipeId === dish.recipeId;
    if (dish.recipeId && !keepsRecipe) {
      const title = await recipeTitleFor(dish.recipeId, user.id);
      if (!title) return failed("That recipe isn't available");
    }

    const values = {
      courseId: course.id,
      recipeId: dish.recipeId,
      title: dish.title,
      description: dish.description,
      servings: dish.servings,
    };

    if (existing) {
      await db
        .update(menuItems)
        .set(values)
        .where(eq(menuItems.id, existing.id));
      if (existing.recipeId !== dish.recipeId) {
        await db
          .update(menuTasks)
          .set({ stepNumbers: null, stepSnapshot: null })
          .where(eq(menuTasks.itemId, existing.id));
      }
    } else {
      const [stats] = await db
        .select({ dishes: count(), last: max(menuItems.sortOrder) })
        .from(menuItems)
        .where(eq(menuItems.courseId, course.id));
      if ((stats?.dishes ?? 0) >= MENU_DISHES_PER_COURSE_MAX) {
        return failed(`A course can hold ${MENU_DISHES_PER_COURSE_MAX} dishes`);
      }
      await db.insert(menuItems).values({
        ...values,
        id: nanoid(),
        menuId: course.menuId,
        sortOrder: (stats?.last ?? -1) + 1,
      });
    }
    await touchMenu({ id: course.menuId, slug: course.slug });
    return ok;
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to save dish", error);
    return failed("That dish didn't save. Try again.");
  }
}

export async function deleteMenuItem(itemId: string): Promise<Result> {
  try {
    const user = await getAuthenticatedUser();
    const item = await findOwnedItem(itemId, user.id);
    if (!item) return failed("That dish doesn't exist any more");
    await db.delete(menuItems).where(eq(menuItems.id, item.id));
    await touchMenu({ id: item.menuId, slug: item.slug });
    return ok;
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to delete dish", error, { itemId });
    return failed("That dish didn't delete. Try again.");
  }
}
