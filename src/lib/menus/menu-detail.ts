import { and, asc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { menuCourses, menuItems, menus, menuTasks } from "@/db/schema.menus";
import { recipeInstructions, recipes } from "@/db/schema.recipes";
import { visibleTo } from "@/lib/search/recipe-summaries";
import type {
  MenuCourse,
  MenuDetail,
  MenuStep,
  MenuTask,
} from "@/lib/types/menu-types";
import { stepsHaveChanged } from "@/lib/utils/menus";
import { EMPTY_SHOPPING_EDITS } from "@/lib/utils/shopping-list";
import { isRecipeSwatch, resolveSwatch } from "@/lib/utils/swatches";

interface VisibleRecipe {
  slug: string;
  servings: number | null;
  swatch: string | null;
}

async function loadVisibleRecipes(
  viewerId: string,
  recipeIds: string[],
): Promise<Map<string, VisibleRecipe>> {
  if (recipeIds.length === 0) return new Map();
  const rows = await db
    .select({
      id: recipes.id,
      slug: recipes.slug,
      servings: recipes.servings,
      swatch: recipes.swatch,
    })
    .from(recipes)
    .where(and(inArray(recipes.id, recipeIds), visibleTo(viewerId)));
  return new Map(rows.map((row) => [row.id, row]));
}

async function loadSteps(
  recipeIds: string[],
): Promise<Map<string, MenuStep[]>> {
  const steps = new Map<string, MenuStep[]>();
  if (recipeIds.length === 0) return steps;
  const rows = await db
    .select({
      recipeId: recipeInstructions.recipeId,
      number: recipeInstructions.stepNumber,
      text: recipeInstructions.instruction,
    })
    .from(recipeInstructions)
    .where(inArray(recipeInstructions.recipeId, recipeIds))
    .orderBy(asc(recipeInstructions.stepNumber));
  for (const row of rows) {
    const list = steps.get(row.recipeId) ?? [];
    list.push({ number: row.number, text: row.text });
    steps.set(row.recipeId, list);
  }
  return steps;
}

// The menu as the viewer may see it: their own, or one shared with the house
export async function loadMenuDetail(
  slug: string,
  viewerId: string,
): Promise<MenuDetail | null> {
  const [menu] = await db
    .select({
      menu: menus,
      ownerName: users.name,
    })
    .from(menus)
    .innerJoin(users, eq(menus.userId, users.id))
    .where(
      and(
        eq(menus.slug, slug),
        or(eq(menus.userId, viewerId), eq(menus.isPublic, true)),
      ),
    )
    .limit(1);
  if (!menu) return null;

  const [courseRows, itemRows, taskRows] = await Promise.all([
    db
      .select()
      .from(menuCourses)
      .where(eq(menuCourses.menuId, menu.menu.id))
      .orderBy(asc(menuCourses.sortOrder)),
    db
      .select()
      .from(menuItems)
      .where(eq(menuItems.menuId, menu.menu.id))
      .orderBy(asc(menuItems.sortOrder)),
    db
      .select()
      .from(menuTasks)
      .where(eq(menuTasks.menuId, menu.menu.id))
      .orderBy(asc(menuTasks.sortOrder)),
  ]);

  const recipeIds = [
    ...new Set(
      itemRows.flatMap((item) => (item.recipeId ? [item.recipeId] : [])),
    ),
  ];
  const visible = await loadVisibleRecipes(viewerId, recipeIds);
  const steps = await loadSteps([...visible.keys()]);

  const courses: MenuCourse[] = courseRows.map((course) => ({
    id: course.id,
    kind: course.kind,
    label: course.label,
    serveTime: course.serveTime,
    dishes: itemRows
      .filter((item) => item.courseId === course.id)
      .map((item) => {
        const recipe = item.recipeId ? visible.get(item.recipeId) : null;
        return {
          id: item.id,
          courseId: item.courseId,
          recipeId: item.recipeId,
          recipeSlug: recipe?.slug ?? null,
          recipeServings: recipe?.servings ?? null,
          swatch: resolveSwatch(
            item.recipeId ?? item.id,
            recipe?.swatch ?? null,
          ),
          title: item.title,
          description: item.description,
          servings: item.servings,
          steps: item.recipeId ? (steps.get(item.recipeId) ?? []) : [],
        };
      }),
  }));

  const dishSteps = new Map(
    courses.flatMap((course) =>
      course.dishes.map((dish) => [dish.id, dish.steps] as const),
    ),
  );
  const tasks: MenuTask[] = taskRows.map((task) => {
    const stepNumbers = task.itemId ? (task.stepNumbers ?? []) : [];
    return {
      id: task.id,
      itemId: task.itemId,
      label: task.label,
      dayOffset: task.dayOffset,
      time: task.time,
      durationMinutes: task.durationMinutes,
      stepNumbers,
      stepsChanged: stepsHaveChanged(
        stepNumbers,
        task.stepSnapshot,
        dishSteps.get(task.itemId ?? "") ?? [],
      ),
      done: task.done,
    };
  });

  const row = menu.menu;
  const storedSwatch = isRecipeSwatch(row.swatch) ? row.swatch : null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    eventDate: row.eventDate,
    guestCount: row.guestCount,
    notes: row.notes,
    swatch: resolveSwatch(row.id, storedSwatch),
    storedSwatch,
    isPublic: row.isPublic,
    printTheme: row.printTheme,
    printSubtitle: row.printSubtitle,
    shoppingEdits: row.shoppingEdits ?? EMPTY_SHOPPING_EDITS,
    isOwner: row.userId === viewerId,
    ownerName: menu.ownerName,
    courses,
    tasks,
  };
}
