"use client";

import {
  BookHeart,
  Clock,
  LayoutList,
  Loader2,
  Plus,
  Search,
  Settings,
  Tags,
  UtensilsCrossed,
  X,
} from "lucide-react";
import Link from "next/link";
import { useId, useRef } from "react";
import {
  buildSearchGroups,
  GlobalSearchResults,
} from "@/components/lists/global-search-results";
import { findPages, QUICK_PICKS } from "@/components/navigation/nav-items";
import { Chip } from "@/components/ui/chip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { LoadError } from "@/components/ui/load-error";
import { useGlobalSearch } from "@/hooks/use-global-search";
import { cn } from "@/lib/utils";

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
}

const QUICK_ACTIONS = [
  { label: "Add a recipe", href: "/recipes/new", icon: Plus },
  { label: "Menus", href: "/menus", icon: UtensilsCrossed },
  { label: "Journal", href: "/journal", icon: BookHeart },
  { label: "Lists", href: "/recipes/lists", icon: LayoutList },
  { label: "Browse tags", href: "/recipes/tags", icon: Tags },
  { label: "Recently opened", href: "/recipes/recent", icon: Clock },
  { label: "Settings", href: "/settings", icon: Settings },
];

const rowClass =
  "flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-left outline-none transition-colors";

export function GlobalSearchModal({
  isOpen,
  onClose,
  userId,
}: GlobalSearchModalProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const search = useGlobalSearch({ isOpen });
  const groups = buildSearchGroups({
    recipes: search.results,
    menus: search.menus,
    pages: findPages(search.completedQuery ?? ""),
    userId,
  });
  const ordered = groups.flatMap((group) => group.rows);
  const selectedIndex = Math.max(
    ordered.findIndex((row) => row.key === search.selectedKey),
    0,
  );
  const selected = ordered[selectedIndex] ?? null;

  const closeOnPlainClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    onClose();
  };

  const followLink = (event: React.MouseEvent<HTMLAnchorElement>) => {
    search.remember();
    closeOnPlainClick(event);
  };

  const open = (href: string) => {
    onClose();
    search.openResult(href);
  };

  const clearRecent = async () => {
    await search.clearRecentSearches();
    inputRef.current?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && ordered.length > 0) {
      event.preventDefault();
      search.setSelectedKey(
        ordered[Math.min(selectedIndex + 1, ordered.length - 1)].key,
      );
    }
    if (event.key === "ArrowUp" && ordered.length > 0) {
      event.preventDefault();
      search.setSelectedKey(ordered[Math.max(selectedIndex - 1, 0)].key);
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (event.metaKey || event.ctrlKey || !selected) {
        if (search.hasQuery) {
          onClose();
          search.viewAll();
        }
        return;
      }
      open(selected.href);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="top-[12vh] max-w-[640px] translate-y-0 gap-0 overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">
          Search the house's recipes and menus, or jump to a page.
        </DialogDescription>

        <div className="p-3">
          <div className="flex items-center gap-3 rounded-control border-2 border-foreground px-4">
            <Search aria-hidden className="size-5 shrink-0" />
            <label htmlFor={inputId} className="sr-only">
              Search recipes and menus
            </label>
            <input
              id={inputId}
              ref={inputRef}
              value={search.query}
              onChange={(event) => search.setQuery(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Search recipes, menus or ingredients"
              autoComplete="off"
              className="h-13 flex-1 bg-transparent text-lead outline-none placeholder:text-muted-foreground"
            />
            {search.isPending ? (
              <Loader2
                aria-hidden
                className="size-4 animate-spin text-muted-foreground"
              />
            ) : (
              search.query && (
                <button
                  type="button"
                  onClick={() => search.setQuery("")}
                  aria-label="Clear search"
                  className="grid size-8 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  <X className="size-4" />
                </button>
              )
            )}
          </div>
        </div>

        <div className="max-h-[min(60vh,440px)] overflow-y-auto px-3 pb-3">
          {!search.hasQuery && (
            <div className="space-y-4 pt-1">
              {search.recentSearches.length > 0 && (
                <div>
                  <div className="flex items-center justify-between px-3 pb-1">
                    <p className="text-caption text-muted-foreground">
                      Recent searches
                    </p>
                    <button
                      type="button"
                      onClick={clearRecent}
                      aria-label="Clear recent searches"
                      className="rounded-full text-caption text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
                    >
                      Clear
                    </button>
                  </div>
                  <ul>
                    {search.recentSearches.map((recent) => (
                      <li key={recent}>
                        <button
                          type="button"
                          onClick={() => search.setQuery(recent)}
                          className={cn(
                            rowClass,
                            "hover:bg-muted/60 focus-visible:bg-muted",
                          )}
                        >
                          <Clock
                            aria-hidden
                            className="size-4 text-muted-foreground"
                          />
                          {recent}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="px-3 lg:hidden">
                <p className="pb-2 text-caption text-muted-foreground">
                  Quick picks
                </p>
                <ul className="flex flex-wrap gap-2">
                  {QUICK_PICKS.map((pick) => (
                    <li key={pick.href}>
                      <Chip className="min-h-11" asChild>
                        <Link href={pick.href} onClick={closeOnPlainClick}>
                          {pick.title}
                        </Link>
                      </Chip>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="px-3 pb-1 text-caption text-muted-foreground">
                  Go to
                </p>
                <ul>
                  {QUICK_ACTIONS.map((action) => (
                    <li key={action.href}>
                      <Link
                        href={action.href}
                        onClick={closeOnPlainClick}
                        className={cn(
                          rowClass,
                          "font-semibold hover:bg-muted/60 focus-visible:bg-muted",
                        )}
                      >
                        <action.icon aria-hidden className="size-4" />
                        {action.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {search.hasQuery &&
            search.hasCompletedSearch &&
            !search.error &&
            ordered.length === 0 && (
              <p className="px-3 py-8 text-center text-muted-foreground">
                Nothing matches “{search.query.trim()}”. Try an ingredient or a
                shorter word.
              </p>
            )}

          {search.hasQuery && search.error && (
            <div className="px-3 py-4 text-center">
              <LoadError message={search.error} />
            </div>
          )}

          {ordered.length > 0 && (
            <GlobalSearchResults
              groups={groups}
              selectedKey={selected?.key ?? null}
              onHover={search.setSelectedKey}
              onFollow={followLink}
            />
          )}
        </div>

        {search.hasQuery && (
          <div className="flex items-center justify-between gap-3 border-t-2 border-background px-5 py-3 text-caption text-muted-foreground">
            <span className="hidden items-center gap-1.5 sm:flex">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd>
              move
              <Kbd>↵</Kbd>
              open
              <Kbd>esc</Kbd>
              close
            </span>
            <Link
              href={search.viewAllHref}
              onClick={followLink}
              className="ml-auto rounded-sm font-semibold text-foreground underline decoration-2 underline-offset-4 outline-none hover:decoration-accent focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              {search.total > 0
                ? `See all ${search.total} in Recipes`
                : "Search in Recipes"}
            </Link>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
