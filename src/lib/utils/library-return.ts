export const LIBRARY_PATH = "/recipes";

const LIBRARY_RETURN_KEY = "tastebase:library-return";
const NOT_A_RECIPE = new Set([
  "compare",
  "favorites",
  "favourites",
  "lists",
  "new",
  "recent",
  "search",
  "tags",
]);

function isRecipePath(pathname: string): boolean {
  const [, section, slug] = pathname.split("/");
  return section === "recipes" && Boolean(slug) && !NOT_A_RECIPE.has(slug);
}

// Filters are kept while someone moves from the library to a recipe and
// between recipes, and dropped once they go anywhere else.
export function nextLibraryReturn(
  current: string | null,
  pathname: string,
  query: string,
): string | null {
  if (pathname === LIBRARY_PATH) {
    return query ? `${LIBRARY_PATH}?${query}` : null;
  }
  return isRecipePath(pathname) ? current : null;
}

export function readLibraryReturn(): string | null {
  try {
    const stored = window.sessionStorage.getItem(LIBRARY_RETURN_KEY);
    return stored?.startsWith(`${LIBRARY_PATH}?`) ? stored : null;
  } catch {
    return null;
  }
}

export function saveLibraryReturn(href: string | null): void {
  try {
    if (href) window.sessionStorage.setItem(LIBRARY_RETURN_KEY, href);
    else window.sessionStorage.removeItem(LIBRARY_RETURN_KEY);
  } catch {
    return;
  }
}
