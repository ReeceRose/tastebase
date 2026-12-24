"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useDebouncedValue } from "@/hooks/use-debounced-search";
import { performGlobalSearch } from "@/lib/server-actions/global-search-actions";
import {
  clearSearchHistory,
  getSearchHistory,
  recordSearchQuery,
} from "@/lib/server-actions/search-history-actions";
import type { MenuSearchMatch } from "@/lib/types/menu-types";
import type { RecipeSummary } from "@/lib/types/recipe-types";

export function recipeHref(recipe: RecipeSummary) {
  return `/recipes/${recipe.slug}`;
}

export function menuHref(menu: MenuSearchMatch) {
  return `/menus/${menu.slug}`;
}

interface UseGlobalSearchProps {
  isOpen: boolean;
}

export function useGlobalSearch({ isOpen }: UseGlobalSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RecipeSummary[]>([]);
  const [menus, setMenus] = useState<MenuSearchMatch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [lastCompletedQuery, setLastCompletedQuery] = useState<string | null>(
    null,
  );
  const latestRequest = useRef(0);
  const debouncedQuery = useDebouncedValue(query, 250);
  const trimmed = query.trim();

  useEffect(() => {
    if (!isOpen) return;
    getSearchHistory(5)
      .then((result) => {
        if (result.success && result.data) {
          setRecentSearches(result.data.map((entry) => entry.query));
        }
      })
      .catch(() => undefined);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const searchFor = debouncedQuery.trim();
    const requestId = latestRequest.current + 1;
    latestRequest.current = requestId;

    if (!searchFor) {
      setResults([]);
      setMenus([]);
      setError(null);
      setTotal(0);
      setIsSearching(false);
      setLastCompletedQuery(null);
      return;
    }

    setIsSearching(true);
    performGlobalSearch(searchFor, 8)
      .then((result) => {
        if (latestRequest.current !== requestId) return;
        setResults(result.recipes);
        setMenus(result.menus);
        setError(result.error);
        setTotal(result.total);
        setSelectedKey(null);
        setLastCompletedQuery(searchFor);
      })
      .catch(() => {
        if (latestRequest.current !== requestId) return;
        setResults([]);
        setMenus([]);
        setError("Search didn't load. Try again.");
        setTotal(0);
        setLastCompletedQuery(searchFor);
      })
      .finally(() => {
        if (latestRequest.current === requestId) setIsSearching(false);
      });
  }, [debouncedQuery, isOpen]);

  useEffect(() => {
    if (isOpen) return;
    setQuery("");
    setResults([]);
    setMenus([]);
    setError(null);
    setTotal(0);
    setSelectedKey(null);
    setIsSearching(false);
    setLastCompletedQuery(null);
  }, [isOpen]);

  const clearRecentSearches = useCallback(async () => {
    const result = await clearSearchHistory().catch(() => null);
    if (result?.success) {
      setRecentSearches([]);
      return;
    }
    toast.error(result?.error ?? "That didn't clear. Please try again.");
  }, []);

  const remember = useCallback(() => {
    if (trimmed) void recordSearchQuery(trimmed, total + menus.length);
  }, [trimmed, total, menus.length]);

  const viewAllHref = trimmed
    ? `/recipes?q=${encodeURIComponent(trimmed)}`
    : "/recipes";

  const openResult = useCallback(
    (href: string) => {
      remember();
      router.push(href);
    },
    [remember, router],
  );

  const viewAll = useCallback(() => {
    remember();
    router.push(viewAllHref);
  }, [remember, router, viewAllHref]);

  return {
    query,
    setQuery,
    results,
    menus,
    error,
    completedQuery: lastCompletedQuery,
    total,
    recentSearches,
    clearRecentSearches,
    selectedKey,
    setSelectedKey,
    openResult,
    viewAll,
    viewAllHref,
    remember,
    isPending: isSearching || (trimmed.length > 0 && query !== debouncedQuery),
    hasQuery: trimmed.length > 0,
    hasCompletedSearch:
      lastCompletedQuery !== null && lastCompletedQuery === trimmed,
  };
}
