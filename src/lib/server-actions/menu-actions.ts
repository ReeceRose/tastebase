"use server";

import { and, desc, eq, inArray, like, or } from "drizzle-orm";
import { nanoid } from "nanoid";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { menuItems, menus } from "@/db/schema.menus";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import { loadMenuDetail } from "@/lib/menus/menu-detail";
import { findOwnedMenu, touchMenu } from "@/lib/menus/menu-ownership";
import { getAuthenticatedUser } from "@/lib/server-actions/base";
import type { ServerActionResult } from "@/lib/server-actions/utils";
import type {
  MenuDetail,
  MenuDetailsInput,
  MenuPrintSettingsInput,
  MenusResult,
} from "@/lib/types/menu-types";
import { isNextRedirectError } from "@/lib/utils";
import {
  addRecipeSlugSuffix,
  generateRecipeSlug,
} from "@/lib/utils/recipe-utils";
import { isRecipeSwatch, resolveSwatch } from "@/lib/utils/swatches";
import {
  menuDetailsSchema,
  menuPrintSettingsSchema,
} from "@/lib/validations/menu-schemas";

const logger = createOperationLogger("menu-actions");
const PREVIEW_TITLES = 4;

async function uniqueMenuSlug(title: string): Promise<string> {
  const base = generateRecipeSlug(title);
  const taken = await db
    .select({ slug: menus.slug })
    .from(menus)
    .where(or(eq(menus.slug, base), like(menus.slug, `${base}-%`)));
  const used = new Set(taken.map((row) => row.slug));
  if (!used.has(base)) return base;
  let counter = 2;
  while (used.has(addRecipeSlugSuffix(base, counter))) counter += 1;
  return addRecipeSlugSuffix(base, counter);
}

export async function getMenus(): Promise<MenusResult> {
  try {
    const user = await getAuthenticatedUser();
    const rows = await db
      .select({
        id: menus.id,
        slug: menus.slug,
        title: menus.title,
        eventDate: menus.eventDate,
        swatch: menus.swatch,
        guestCount: menus.guestCount,
        isPublic: menus.isPublic,
        userId: menus.userId,
        ownerName: users.name,
      })
      .from(menus)
      .innerJoin(users, eq(menus.userId, users.id))
      .where(or(eq(menus.userId, user.id), eq(menus.isPublic, true)))
      .orderBy(desc(menus.eventDate));
    if (rows.length === 0) return { menus: [], error: null };

    const items = await db
      .select({ menuId: menuItems.menuId, title: menuItems.title })
      .from(menuItems)
      .where(
        inArray(
          menuItems.menuId,
          rows.map((row) => row.id),
        ),
      );
    const titles = new Map<string, string[]>();
    for (const item of items) {
      titles.set(item.menuId, [...(titles.get(item.menuId) ?? []), item.title]);
    }

    const summaries = rows.map((row) => {
      const dishTitles = titles.get(row.id) ?? [];
      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        eventDate: row.eventDate,
        swatch: resolveSwatch(row.id, row.swatch),
        guestCount: row.guestCount,
        dishCount: dishTitles.length,
        previewTitles: [...new Set(dishTitles)].slice(0, PREVIEW_TITLES),
        isPublic: row.isPublic,
        isOwner: row.userId === user.id,
        ownerName: row.ownerName,
      };
    });
    return { menus: summaries, error: null };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load menus", error);
    return { menus: [], error: "Your menus didn't load. Try again." };
  }
}

export async function getMenu(slug: string): Promise<MenuDetail | null> {
  try {
    const user = await getAuthenticatedUser();
    return await loadMenuDetail(slug, user.id);
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load menu", error, { slug });
    throw new Error("That menu didn't load. Try again.");
  }
}

export async function createMenu(
  draftId: string,
  input: MenuDetailsInput,
): Promise<ServerActionResult<{ slug: string }>> {
  try {
    const user = await getAuthenticatedUser();
    const parsed = menuDetailsSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Check the menu and retry",
      };
    }
    const slug = await uniqueMenuSlug(parsed.data.title);
    const id = /^[A-Za-z0-9_-]{21}$/.test(draftId) ? draftId : nanoid();
    await db
      .insert(menus)
      .values({ ...parsed.data, id, slug, userId: user.id });
    revalidatePath("/menus");
    logger.info({ menuId: id, userId: user.id }, "Created menu");
    return { success: true, data: { slug } };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to create menu", error);
    return { success: false, error: "That menu didn't save. Try again." };
  }
}

export async function updateMenuDetails(
  menuId: string,
  input: MenuDetailsInput,
): Promise<ServerActionResult<null>> {
  try {
    const user = await getAuthenticatedUser();
    const menu = await findOwnedMenu(menuId, user.id);
    if (!menu)
      return { success: false, error: "That menu isn't yours to edit" };
    const parsed = menuDetailsSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Check the menu and retry",
      };
    }
    await db
      .update(menus)
      .set({
        ...parsed.data,
        swatch: isRecipeSwatch(parsed.data.swatch) ? parsed.data.swatch : null,
      })
      .where(eq(menus.id, menu.id));
    await touchMenu(menu);
    return { success: true, data: null };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to update menu", error, { menuId });
    return { success: false, error: "That change didn't save. Try again." };
  }
}

export async function saveMenuPrintSettings(
  menuId: string,
  input: MenuPrintSettingsInput,
): Promise<ServerActionResult<null>> {
  try {
    const user = await getAuthenticatedUser();
    const menu = await findOwnedMenu(menuId, user.id);
    if (!menu)
      return { success: false, error: "That menu isn't yours to edit" };
    const parsed = menuPrintSettingsSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Those print settings aren't valid" };
    }
    await db
      .update(menus)
      .set(parsed.data)
      .where(and(eq(menus.id, menu.id), eq(menus.userId, user.id)));
    revalidatePath(`/menus/${menu.slug}`);
    return { success: true, data: null };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to save menu print settings", error, { menuId });
    return { success: false, error: "Those settings didn't save" };
  }
}

export async function deleteMenu(
  menuId: string,
): Promise<ServerActionResult<null>> {
  try {
    const user = await getAuthenticatedUser();
    const menu = await findOwnedMenu(menuId, user.id);
    if (!menu)
      return { success: false, error: "That menu isn't yours to delete" };
    await db.delete(menus).where(eq(menus.id, menu.id));
    revalidatePath("/menus");
    logger.info({ menuId, userId: user.id }, "Deleted menu");
    return { success: true, data: null };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to delete menu", error, { menuId });
    return { success: false, error: "That menu didn't delete. Try again." };
  }
}
