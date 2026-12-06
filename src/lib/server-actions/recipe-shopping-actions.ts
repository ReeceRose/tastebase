"use server";

import { createOperationLogger, logError } from "@/lib/logging/logger";
import { getAuthenticatedUser } from "@/lib/server-actions/base";
import type { ServerActionResult } from "@/lib/server-actions/utils";
import {
  findShoppingRecipe,
  loadRecipeShoppingData,
} from "@/lib/shopping/recipe-shopping";
import type { ShoppingData } from "@/lib/types/shopping-list-types";
import { isNextRedirectError } from "@/lib/utils";

const logger = createOperationLogger("recipe-shopping-actions");

export async function getRecipeShoppingData(
  slug: string,
): Promise<ServerActionResult<ShoppingData>> {
  try {
    const user = await getAuthenticatedUser();
    const recipe = await findShoppingRecipe(slug, user.id);
    if (!recipe) return { success: false, error: "Recipe not found" };
    return {
      success: true,
      data: await loadRecipeShoppingData(recipe, user.id),
    };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Failed to load recipe shopping list", error, { slug });
    return { success: false, error: "The shopping list didn't load" };
  }
}
