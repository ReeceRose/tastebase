import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { menuCourses, menuItems, menus } from "@/db/schema.menus";

export interface OwnedMenu {
  id: string;
  slug: string;
}

export async function findOwnedMenu(
  menuId: string,
  userId: string,
): Promise<OwnedMenu | null> {
  const [menu] = await db
    .select({ id: menus.id, slug: menus.slug })
    .from(menus)
    .where(and(eq(menus.id, menuId), eq(menus.userId, userId)))
    .limit(1);
  return menu ?? null;
}

export async function findOwnedCourse(courseId: string, userId: string) {
  const [course] = await db
    .select({ id: menuCourses.id, menuId: menus.id, slug: menus.slug })
    .from(menuCourses)
    .innerJoin(menus, eq(menuCourses.menuId, menus.id))
    .where(and(eq(menuCourses.id, courseId), eq(menus.userId, userId)))
    .limit(1);
  return course ?? null;
}

export async function findOwnedItem(itemId: string, userId: string) {
  const [item] = await db
    .select({
      id: menuItems.id,
      menuId: menus.id,
      slug: menus.slug,
      recipeId: menuItems.recipeId,
      title: menuItems.title,
    })
    .from(menuItems)
    .innerJoin(menus, eq(menuItems.menuId, menus.id))
    .where(and(eq(menuItems.id, itemId), eq(menus.userId, userId)))
    .limit(1);
  return item ?? null;
}

export async function touchMenu(menu: OwnedMenu) {
  await db
    .update(menus)
    .set({ updatedAt: new Date() })
    .where(eq(menus.id, menu.id));
  revalidatePath("/menus");
  revalidatePath(`/menus/${menu.slug}`);
}
