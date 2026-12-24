import { and, asc, between, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { menus, menuTasks } from "@/db/schema.menus";
import type { HomeMenu } from "@/lib/types/home-types";
import { daysBetween, shiftDay } from "@/lib/utils/menus";
import { resolveSwatch } from "@/lib/utils/swatches";

export const NEXT_MENU_DAYS = 14;

// The nearest menu in the next two weeks. The viewer's own menu goes first
// when it has prep for today, ticked or not, so ticking never swaps menus.
export async function loadNextMenu(
  userId: string,
  today: string,
): Promise<HomeMenu | null> {
  const upcoming = await db
    .select({
      id: menus.id,
      slug: menus.slug,
      title: menus.title,
      swatch: menus.swatch,
      eventDate: menus.eventDate,
      userId: menus.userId,
      ownerName: users.name,
    })
    .from(menus)
    .innerJoin(users, eq(menus.userId, users.id))
    .where(
      and(
        or(eq(menus.userId, userId), eq(menus.isPublic, true)),
        between(menus.eventDate, today, shiftDay(today, NEXT_MENU_DAYS)),
      ),
    )
    .orderBy(asc(menus.eventDate), asc(menus.createdAt), asc(menus.id));
  if (upcoming.length === 0) return null;

  const tasks = await db
    .select()
    .from(menuTasks)
    .where(
      inArray(
        menuTasks.menuId,
        upcoming.map((menu) => menu.id),
      ),
    )
    .orderBy(asc(menuTasks.time), asc(menuTasks.sortOrder));
  const todaysTasks = (menuId: string, eventDate: string) =>
    tasks.filter(
      (task) =>
        task.menuId === menuId &&
        task.dayOffset === daysBetween(eventDate, today),
    );

  const own = upcoming.filter((menu) => menu.userId === userId);
  const nearest = upcoming[0];
  const menu =
    own.find((item) => todaysTasks(item.id, item.eventDate).length > 0) ??
    own.find((item) => item.eventDate === nearest.eventDate) ??
    nearest;

  return {
    id: menu.id,
    slug: menu.slug,
    title: menu.title,
    swatch: resolveSwatch(menu.id, menu.swatch),
    eventDate: menu.eventDate,
    today,
    isOwner: menu.userId === userId,
    ownerName: menu.ownerName,
    tasks: todaysTasks(menu.id, menu.eventDate)
      .filter((task) => !task.done)
      .map((task) => ({ id: task.id, label: task.label, time: task.time })),
  };
}
