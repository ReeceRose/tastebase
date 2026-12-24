import { and, desc, eq, inArray, or, type SQL, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { menuItems, menus } from "@/db/schema.menus";
import {
  contains,
  likePattern,
  parseSearchTerms,
} from "@/lib/search/recipe-text-search";
import type { MenuSearchMatch } from "@/lib/types/menu-types";
import { resolveSwatch } from "@/lib/utils/swatches";

function containsAny(text: string, terms: string[]): boolean {
  const lower = text.toLowerCase();
  return terms.some((term) => lower.includes(term.toLowerCase()));
}

// Every word has to appear in the menu's name or one of its dishes. Menus with
// the whole search in their name come first, then the latest dates.
export async function searchMenus(
  userId: string,
  query: string,
  limit: number,
): Promise<MenuSearchMatch[]> {
  const terms = parseSearchTerms(query);
  if (terms.length === 0) return [];

  const inTitle = terms.map((term) => contains(menus.title, likePattern(term)));
  const inMenu = terms.map(
    (term, index): SQL => sql`(${inTitle[index]} OR EXISTS (
      SELECT 1 FROM ${menuItems}
      WHERE ${menuItems.menuId} = ${menus.id}
      AND ${contains(menuItems.title, likePattern(term))}
    ))`,
  );
  const titleMatches = sql<number>`CASE WHEN ${and(...inTitle)} THEN 1 ELSE 0 END`;

  const rows = await db
    .select({
      id: menus.id,
      slug: menus.slug,
      title: menus.title,
      eventDate: menus.eventDate,
      swatch: menus.swatch,
      userId: menus.userId,
      ownerName: users.name,
      titleMatches,
    })
    .from(menus)
    .innerJoin(users, eq(menus.userId, users.id))
    .where(
      and(or(eq(menus.userId, userId), eq(menus.isPublic, true)), ...inMenu),
    )
    .orderBy(desc(titleMatches), desc(menus.eventDate))
    .limit(limit);
  if (rows.length === 0) return [];

  const dishes = await db
    .select({ menuId: menuItems.menuId, title: menuItems.title })
    .from(menuItems)
    .where(
      inArray(
        menuItems.menuId,
        rows.map((row) => row.id),
      ),
    );

  return rows.map((row) => {
    const titleMatch = row.titleMatches === 1;
    const dish = titleMatch
      ? null
      : dishes.find(
          (item) => item.menuId === row.id && containsAny(item.title, terms),
        );
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      eventDate: row.eventDate,
      swatch: resolveSwatch(row.id, row.swatch),
      ownerId: row.userId,
      ownerName: row.ownerName,
      titleMatch,
      matchedDish: dish?.title ?? null,
    };
  });
}
