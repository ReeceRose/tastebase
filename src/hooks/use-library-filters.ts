"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import { useDebouncedValue } from "@/hooks/use-debounced-search";
import type {
  LibraryFilters,
  LibraryFilterUpdate,
} from "@/lib/types/recipe-types";
import { libraryParamsToQuery } from "@/lib/utils/library-params";

// The URL holds the filters. Choices show straight away, and a second choice
// made before the first has loaded builds on it.
export function useLibraryFilters(saved: LibraryFilters, basePath: string) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [filters, showFilters] = useOptimistic(saved);
  const [text, setText] = useState(saved.query ?? "");
  const debouncedText = useDebouncedValue(text, 350);
  const latest = useRef(filters);
  latest.current = filters;
  const sentQuery = useRef(saved.query ?? "");

  const update = (change: LibraryFilterUpdate) => {
    const next = { ...latest.current, page: 1, ...change };
    latest.current = next;
    const query = libraryParamsToQuery(next);
    startTransition(() => {
      showFilters(next);
      router.replace(query ? `${basePath}?${query}` : basePath, {
        scroll: false,
      });
    });
  };
  const latestUpdate = useRef(update);
  latestUpdate.current = update;

  useEffect(() => {
    const incoming = saved.query ?? "";
    if (incoming === sentQuery.current) return;
    sentQuery.current = incoming;
    setText(incoming);
  }, [saved.query]);

  useEffect(() => {
    const trimmed = debouncedText.trim();
    if (trimmed === (latest.current.query ?? "")) return;
    sentQuery.current = trimmed;
    latestUpdate.current({ query: trimmed || null });
  }, [debouncedText]);

  return { filters, text, setText, update, isPending };
}
