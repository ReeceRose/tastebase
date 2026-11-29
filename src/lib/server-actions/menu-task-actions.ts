"use server";

import { and, asc, count, eq, max } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/db";
import { menuTasks } from "@/db/schema.menus";
import { recipeInstructions } from "@/db/schema.recipes";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import {
  findOwnedItem,
  findOwnedMenu,
  touchMenu,
} from "@/lib/menus/menu-ownership";
import { getAuthenticatedUser } from "@/lib/server-actions/base";
import type { ServerActionResult } from "@/lib/server-actions/utils";
import type { MenuTaskInput } from "@/lib/types/menu-types";
import { isNextRedirectError } from "@/lib/utils";
import { MENU_TASKS_MAX, snapshotStep } from "@/lib/utils/menus";
import { menuTaskSchema } from "@/lib/validations/menu-schemas";

const logger = createOperationLogger("menu-task-actions");

type Result = ServerActionResult<null>;

function failed(error: string): Result {
  return { success: false, error };
}

async function findOwnedTask(taskId: string, menuId: string) {
  const [task] = await db
    .select({ id: menuTasks.id })
    .from(menuTasks)
    .where(and(eq(menuTasks.id, taskId), eq(menuTasks.menuId, menuId)))
    .limit(1);
  return task ?? null;
}

interface LinkedSteps {
  numbers: number[] | null;
  snapshot: string[] | null;
  error: string | null;
}

async function linkSteps(
  recipeId: string | null,
  requested: number[],
): Promise<LinkedSteps> {
  if (!recipeId || requested.length === 0) {
    return { numbers: null, snapshot: null, error: null };
  }
  const steps = await db
    .select({
      number: recipeInstructions.stepNumber,
      text: recipeInstructions.instruction,
    })
    .from(recipeInstructions)
    .where(eq(recipeInstructions.recipeId, recipeId))
    .orderBy(asc(recipeInstructions.stepNumber));
  const numbers = [...new Set(requested)].sort((a, b) => a - b);
  const snapshot: string[] = [];
  for (const number of numbers) {
    const step = steps.find((item) => item.number === number);
    if (!step)
      return {
        numbers: null,
        snapshot: null,
        error: "Pick steps from the recipe",
      };
    snapshot.push(snapshotStep(step.text));
  }
  return { numbers, snapshot, error: null };
}

export async function saveMenuTask(
  menuId: string,
  input: MenuTaskInput,
): Promise<Result> {
  try {
    const user = await getAuthenticatedUser();
    const menu = await findOwnedMenu(menuId, user.id);
    if (!menu) return failed("That menu isn't yours to edit");
    const parsed = menuTaskSchema.safeParse(input);
    if (!parsed.success) {
      return failed(parsed.error.issues[0]?.message ?? "Check the task");
    }
    const task = parsed.data;

    const item = task.itemId ? await findOwnedItem(task.itemId, user.id) : null;
    if (task.itemId && (!item || item.menuId !== menu.id)) {
      return failed("That dish isn't on this menu");
    }
    const steps = await linkSteps(item?.recipeId ?? null, task.stepNumbers);
    if (steps.error) return failed(steps.error);

    const values = {
      itemId: item?.id ?? null,
      label: task.label,
      dayOffset: task.dayOffset,
      time: task.time,
      durationMinutes: task.durationMinutes,
      stepNumbers: steps.numbers,
      stepSnapshot: steps.snapshot,
    };

    if (task.id) {
      const existing = await findOwnedTask(task.id, menu.id);
      if (!existing) return failed("That task doesn't exist any more");
      await db
        .update(menuTasks)
        .set(values)
        .where(eq(menuTasks.id, existing.id));
    } else {
      const [stats] = await db
        .select({ tasks: count(), last: max(menuTasks.sortOrder) })
        .from(menuTasks)
        .where(eq(menuTasks.menuId, menu.id));
      if ((stats?.tasks ?? 0) >= MENU_TASKS_MAX) {
        return failed(`A menu can hold ${MENU_TASKS_MAX} tasks`);
      }
      await db.insert(menuTasks).values({
        ...values,
        id: nanoid(),
        menuId: menu.id,
        sortOrder: (stats?.last ?? -1) + 1,
      });
    }
    await touchMenu(menu);
    return { success: true, data: null };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to save task", error, { menuId });
    return failed("That task didn't save. Try again.");
  }
}

export async function setMenuTaskDone(
  menuId: string,
  taskId: string,
  done: boolean,
): Promise<Result> {
  try {
    const user = await getAuthenticatedUser();
    const menu = await findOwnedMenu(menuId, user.id);
    if (!menu) return failed("That menu isn't yours to edit");
    const task = await findOwnedTask(taskId, menu.id);
    if (!task) return failed("That task doesn't exist any more");
    await db
      .update(menuTasks)
      .set({ done: Boolean(done) })
      .where(eq(menuTasks.id, task.id));
    await touchMenu(menu);
    return { success: true, data: null };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to tick task", error, { menuId, taskId });
    return failed("That didn't save. Try again.");
  }
}

export async function deleteMenuTask(
  menuId: string,
  taskId: string,
): Promise<Result> {
  try {
    const user = await getAuthenticatedUser();
    const menu = await findOwnedMenu(menuId, user.id);
    if (!menu) return failed("That menu isn't yours to edit");
    const task = await findOwnedTask(taskId, menu.id);
    if (!task) return failed("That task doesn't exist any more");
    await db.delete(menuTasks).where(eq(menuTasks.id, task.id));
    await touchMenu(menu);
    return { success: true, data: null };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to delete task", error, { menuId, taskId });
    return failed("That task didn't delete. Try again.");
  }
}
