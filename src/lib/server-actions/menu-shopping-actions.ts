"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { menus } from "@/db/schema.menus";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import { loadMenuDetail } from "@/lib/menus/menu-detail";
import { findOwnedMenu } from "@/lib/menus/menu-ownership";
import { loadMenuShoppingData } from "@/lib/menus/menu-shopping";
import { getAuthenticatedUser } from "@/lib/server-actions/base";
import type { ServerActionResult } from "@/lib/server-actions/utils";
import type {
  MenuShopping,
  ShoppingData,
  ShoppingListEdits,
} from "@/lib/types/shopping-list-types";
import { isNextRedirectError } from "@/lib/utils";
import { shoppingListEditsSchema } from "@/lib/validations/menu-schemas";

const logger = createOperationLogger("menu-shopping-actions");

export async function getMenuShoppingData(
  slug: string,
): Promise<ServerActionResult<ShoppingData>> {
  try {
    const user = await getAuthenticatedUser();
    const menu = await loadMenuDetail(slug, user.id);
    if (!menu) return { success: false, error: "That menu wasn't found" };
    return { success: true, data: await loadMenuShoppingData(menu, user.id) };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load shopping list", error, { slug });
    return { success: false, error: "The shopping list didn't load" };
  }
}

// Null when there's no such menu, or the person can't see it
export async function getMenuShopping(
  slug: string,
): Promise<ServerActionResult<MenuShopping | null>> {
  try {
    const user = await getAuthenticatedUser();
    const menu = await loadMenuDetail(slug, user.id);
    if (!menu) return { success: true, data: null };
    const data = await loadMenuShoppingData(menu, user.id);
    return {
      success: true,
      data: {
        menu: {
          id: menu.id,
          slug: menu.slug,
          title: menu.title,
          eventDate: menu.eventDate,
          printTheme: menu.printTheme,
          shoppingEdits: menu.shoppingEdits,
          isOwner: menu.isOwner,
        },
        data,
      },
    };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load menu shopping page", error, { slug });
    return { success: false, error: "The shopping list didn't load" };
  }
}

export async function saveShoppingListEdits(
  menuId: string,
  edits: ShoppingListEdits,
): Promise<ServerActionResult<null>> {
  try {
    const user = await getAuthenticatedUser();
    const menu = await findOwnedMenu(menuId, user.id);
    if (!menu)
      return { success: false, error: "That menu isn't yours to edit" };
    const parsed = shoppingListEditsSchema.safeParse(edits);
    if (!parsed.success) {
      return { success: false, error: "Those changes aren't valid" };
    }
    await db
      .update(menus)
      .set({ shoppingEdits: parsed.data })
      .where(and(eq(menus.id, menu.id), eq(menus.userId, user.id)));
    revalidatePath(`/menus/${menu.slug}`);
    revalidatePath(`/menus/${menu.slug}/shopping`);
    return { success: true, data: null };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to save shopping list", error, { menuId });
    return { success: false, error: "That change didn't save" };
  }
}
