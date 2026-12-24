import Link from "next/link";
import type { NavItem } from "@/components/navigation/nav-items";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { menuHref, recipeHref } from "@/hooks/use-global-search";
import { AvatarSize } from "@/lib/types";
import type { MenuSearchMatch } from "@/lib/types/menu-types";
import type { RecipeSummary } from "@/lib/types/recipe-types";
import { cn } from "@/lib/utils";
import { formatMenuDate } from "@/lib/utils/menus";
import { swatchClasses } from "@/lib/utils/swatches";
import { formatTotalTime } from "@/lib/utils/time-formatting";

export interface SearchResultRow {
  key: string;
  href: string;
  title: string;
  detail: string | null;
  leading: React.ReactNode;
  trailing: React.ReactNode;
}

export interface SearchResultGroup {
  label: string;
  rows: SearchResultRow[];
}

interface BuildSearchGroupsInput {
  recipes: RecipeSummary[];
  menus: MenuSearchMatch[];
  pages: NavItem[];
  userId: string;
}

function recipeRow(recipe: RecipeSummary): SearchResultRow {
  return {
    key: `recipe-${recipe.id}`,
    href: recipeHref(recipe),
    title: recipe.title,
    detail: [
      recipe.source,
      recipe.cuisine,
      formatTotalTime(recipe.totalMinutes),
      recipe.isPublic ? null : "Only you",
    ]
      .filter(Boolean)
      .join(" · "),
    leading: (
      <span
        aria-hidden
        className={cn(
          "size-3.5 shrink-0 rounded-full",
          swatchClasses(recipe.swatch).bg,
        )}
      />
    ),
    trailing: (
      <MemberAvatar
        userId={recipe.author.id}
        name={recipe.author.name}
        size={AvatarSize.SM}
        decorative
      />
    ),
  };
}

function menuRow(menu: MenuSearchMatch): SearchResultRow {
  return {
    key: `menu-${menu.id}`,
    href: menuHref(menu),
    title: menu.title,
    detail: [formatMenuDate(menu.eventDate), menu.matchedDish]
      .filter(Boolean)
      .join(" · "),
    leading: (
      <span
        aria-hidden
        className={cn(
          "size-3.5 shrink-0 rounded-full",
          swatchClasses(menu.swatch).bg,
        )}
      />
    ),
    trailing: (
      <MemberAvatar
        userId={menu.ownerId}
        name={menu.ownerName}
        size={AvatarSize.SM}
        decorative
      />
    ),
  };
}

function pageRow(page: NavItem): SearchResultRow {
  return {
    key: `page-${page.href}`,
    href: page.href,
    title: page.title,
    detail: null,
    leading: <page.icon aria-hidden className="size-4 shrink-0" />,
    trailing: null,
  };
}

export function buildSearchGroups({
  recipes,
  menus,
  pages,
  userId,
}: BuildSearchGroupsInput): SearchResultGroup[] {
  const yours = recipes.filter((recipe) => recipe.author.id === userId);
  const fromHouse = recipes.filter((recipe) => recipe.author.id !== userId);
  const menuGroup = { label: "Menus", rows: menus.map(menuRow) };
  const menuNamed = menus.some((menu) => menu.titleMatch);

  return [
    ...(menuNamed ? [menuGroup] : []),
    { label: "Your recipes", rows: yours.map(recipeRow) },
    { label: "From the house", rows: fromHouse.map(recipeRow) },
    ...(menuNamed ? [] : [menuGroup]),
    { label: "Go to", rows: pages.map(pageRow) },
  ].filter((group) => group.rows.length > 0);
}

interface GlobalSearchResultsProps {
  groups: SearchResultGroup[];
  selectedKey: string | null;
  onHover: (key: string) => void;
  onFollow: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function GlobalSearchResults({
  groups,
  selectedKey,
  onHover,
  onFollow,
}: GlobalSearchResultsProps) {
  return (
    <ul aria-label="Results" className="space-y-3">
      {groups.map((group) => (
        <li key={group.label}>
          <p className="px-3 pb-1 text-caption text-muted-foreground">
            {group.label}
          </p>
          <ul>
            {group.rows.map((row) => (
              <li key={row.key}>
                <Link
                  href={row.href}
                  onMouseEnter={() => onHover(row.key)}
                  onClick={onFollow}
                  aria-current={row.key === selectedKey ? "true" : undefined}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-left outline-none transition-colors",
                    row.key === selectedKey ? "bg-muted" : "hover:bg-muted/60",
                  )}
                >
                  {row.leading}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-extrabold">
                      {row.title}
                    </span>
                    {row.detail && (
                      <span className="block truncate text-meta font-normal text-muted-foreground">
                        {row.detail}
                      </span>
                    )}
                  </span>
                  {row.trailing}
                </Link>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
