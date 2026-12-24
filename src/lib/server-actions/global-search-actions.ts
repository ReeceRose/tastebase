"use server";

import { createOperationLogger, logError } from "@/lib/logging/logger";
import { searchMenus } from "@/lib/search/menu-search";
import { searchRecipes } from "@/lib/search/recipe-search";
import { findRecipeSummariesByIds } from "@/lib/search/recipe-summaries";
import { getAuthenticatedUser } from "@/lib/server-actions/base";
import { SortOrder } from "@/lib/types";
import type { MenuSearchMatch } from "@/lib/types/menu-types";
import type { RecipeSummary } from "@/lib/types/recipe-types";
import { isNextRedirectError } from "@/lib/utils";

const logger = createOperationLogger("global-search-actions");
const MENU_LIMIT = 4;

interface GlobalSearchResult {
  success: boolean;
  recipes: RecipeSummary[];
  menus: MenuSearchMatch[];
  total: number;
  error: string | null;
}

export async function performGlobalSearch(
  query: string,
  limit: number = 8,
): Promise<GlobalSearchResult> {
  try {
    const user = await getAuthenticatedUser();
    const [result, menus] = await Promise.all([
      searchRecipes(user.id, {
        query: query.trim(),
        limit,
        offset: 0,
        sortBy: "relevance",
        sortOrder: SortOrder.DESC,
      }),
      searchMenus(user.id, query, MENU_LIMIT),
    ]);
    const recipes = await findRecipeSummariesByIds(user.id, result.ids);
    return { success: true, recipes, menus, total: result.total, error: null };
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    logError(logger, "Global search failed", error, { query });
    return {
      success: false,
      recipes: [],
      menus: [],
      total: 0,
      error: "Search didn't load. Try again.",
    };
  }
}
