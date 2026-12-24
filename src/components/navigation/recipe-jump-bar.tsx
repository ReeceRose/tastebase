"use client";

import { type MouseEvent, useEffect, useRef } from "react";
import { StartCookingButton } from "@/components/navigation/start-cooking-button";
import {
  recipeSectionOf,
  useRecipeSections,
} from "@/hooks/use-recipe-sections";
import { RecipeSectionId } from "@/lib/types";
import { cn } from "@/lib/utils";

const SECTION_GAP = 16;
const TOAST_GAP = 12;

const LABELS: Record<RecipeSectionId, string> = {
  [RecipeSectionId.INGREDIENTS]: "Ingredients",
  [RecipeSectionId.METHOD]: "Method",
  [RecipeSectionId.HOUSE]: "Notes",
};

const ALL_SECTIONS = Object.values(RecipeSectionId);
const WITHOUT_METHOD = ALL_SECTIONS.filter(
  (id) => id !== RecipeSectionId.METHOD,
);

interface RecipeJumpBarProps {
  slug: string;
  hasSteps: boolean;
}

export function RecipeJumpBar({ slug, hasSteps }: RecipeJumpBarProps) {
  const sections = hasSteps ? ALL_SECTIONS : WITHOUT_METHOD;
  const { startHidden, current } = useRecipeSections(sections);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!startHidden) return;
    const root = document.documentElement;
    const makeRoom = () => {
      const height = bar.current?.offsetHeight ?? 0;
      root.style.setProperty("--toast-floor", `${height + TOAST_GAP}px`);
      root.style.scrollPaddingBottom = `${height}px`;
    };
    makeRoom();
    window.addEventListener("resize", makeRoom);
    return () => {
      window.removeEventListener("resize", makeRoom);
      root.style.removeProperty("--toast-floor");
      root.style.scrollPaddingBottom = "";
    };
  }, [startHidden]);

  const jump = (event: MouseEvent<HTMLAnchorElement>, id: RecipeSectionId) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    const heading = document.getElementById(id);
    const section = recipeSectionOf(id);
    if (!heading || !section) return;
    event.preventDefault();

    const { pathname, search } = window.location;
    window.history.replaceState(null, "", `${pathname}${search}#${id}`);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: section.getBoundingClientRect().top + window.scrollY - SECTION_GAP,
      behavior: calm ? "auto" : "smooth",
    });
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  };

  if (!startHidden) return null;

  return (
    <div
      ref={bar}
      className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-border bg-card px-3 pt-2 pb-[calc(84px+max(0.5rem,env(safe-area-inset-bottom)))] motion-safe:animate-in motion-safe:fade-in lg:hidden"
    >
      <nav aria-label="On this recipe" className="flex min-w-0 flex-1">
        {sections.map((id) => (
          <a
            key={id}
            href={`#${id}`}
            onClick={(event) => jump(event, id)}
            aria-current={current === id ? "location" : undefined}
            className={cn(
              "grid min-h-11 flex-auto place-items-center rounded-control px-1.5 text-meta outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
              current === id
                ? "bg-muted text-foreground"
                : "text-muted-foreground",
            )}
          >
            {LABELS[id]}
          </a>
        ))}
      </nav>
      <StartCookingButton slug={slug} compact />
    </div>
  );
}
