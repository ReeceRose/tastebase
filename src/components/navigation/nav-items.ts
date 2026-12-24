import {
  BookHeart,
  Clock,
  Heart,
  House,
  LayoutList,
  type LucideIcon,
  NotebookText,
  Settings,
  Tags,
  UtensilsCrossed,
} from "lucide-react";
import { NavCountKey } from "@/lib/types";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  countKey?: NavCountKey;
  matchPrefixes?: string[];
}

export interface QuickPick {
  title: string;
  href: string;
}

export const PRIMARY_NAV: NavItem[] = [
  { title: "Home", href: "/", icon: House },
  {
    title: "Recipes",
    href: "/recipes",
    icon: NotebookText,
    countKey: NavCountKey.RECIPES,
    matchPrefixes: ["/search"],
  },
  {
    title: "Favourites",
    href: "/recipes/favourites",
    icon: Heart,
    countKey: NavCountKey.FAVOURITES,
  },
  { title: "Lists", href: "/recipes/lists", icon: LayoutList },
  { title: "Menus", href: "/menus", icon: UtensilsCrossed },
  { title: "Journal", href: "/journal", icon: BookHeart },
  { title: "Recent", href: "/recipes/recent", icon: Clock },
  { title: "Tags", href: "/recipes/tags", icon: Tags },
];

export const SETTINGS_NAV: NavItem = {
  title: "Settings",
  href: "/settings",
  icon: Settings,
};

export const BROWSE_NAV: NavItem[] = [...PRIMARY_NAV, SETTINGS_NAV];

const MOBILE_TAB_PATHS = new Set(["/", "/recipes", "/journal"]);

export const MOBILE_TABS: NavItem[] = PRIMARY_NAV.filter((item) =>
  MOBILE_TAB_PATHS.has(item.href),
);

export const QUICK_PICKS: QuickPick[] = [
  { title: "Under 30 minutes", href: "/recipes?maxTime=30" },
  { title: "Top rated", href: "/recipes?sort=averageRating" },
  { title: "Easy wins", href: "/recipes?difficulty=easy" },
];

// Pages whose name starts with what was typed. Two letters or fewer match too
// much to be useful.
export function findPages(query: string): NavItem[] {
  const typed = query.trim().toLowerCase();
  if (typed.length < 3) return [];
  return BROWSE_NAV.filter((item) =>
    item.title.toLowerCase().startsWith(typed),
  );
}

// Pages with a search field of their own.
export function isLibraryPath(pathname: string): boolean {
  return (
    pathname === "/recipes" ||
    pathname === "/recipes/favourites" ||
    /^\/recipes\/lists\/[^/]+$/.test(pathname)
  );
}

const RESERVED_RECIPE_PATHS = new Set([
  "/recipes/favourites",
  "/recipes/favorites",
  "/recipes/recent",
  "/recipes/lists",
  "/recipes/tags",
  "/recipes/new",
]);

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.href === "/") return pathname === "/";
  if (pathname === item.href) return true;
  if (item.matchPrefixes?.some((prefix) => pathname.startsWith(prefix))) {
    return true;
  }
  if (item.href === "/recipes") {
    return (
      pathname.startsWith("/recipes/") &&
      ![...RESERVED_RECIPE_PATHS].some((path) => pathname.startsWith(path))
    );
  }
  return pathname.startsWith(`${item.href}/`);
}
