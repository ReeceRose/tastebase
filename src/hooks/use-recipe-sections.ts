"use client";

import { useEffect, useState } from "react";
import type { RecipeSectionId } from "@/lib/types";
import { START_COOKING_ID } from "@/lib/utils/recipe-sections";

// The tab bar hides this much of the bottom of the screen
const TAB_BAR_HEIGHT = 72;
// A section counts as the current one once it reaches this far up the screen
const READING_LINE = 0.35;

interface RecipeSections {
  startHidden: boolean;
  current: RecipeSectionId | null;
}

export function recipeSectionOf(id: RecipeSectionId): HTMLElement | null {
  const heading = document.getElementById(id);
  return heading?.closest("section") ?? heading;
}

function isStartHidden(): boolean {
  const start = document.getElementById(START_COOKING_ID);
  if (!start) return true;
  const { top, bottom } = start.getBoundingClientRect();
  return top < 0 || bottom > window.innerHeight - TAB_BAR_HEIGHT;
}

function currentSection(ids: RecipeSectionId[]): RecipeSectionId | null {
  const { scrollHeight } = document.documentElement;
  const atEnd = window.scrollY + window.innerHeight >= scrollHeight - 2;
  // At the end of the page a short last section can't reach the line
  const line = window.innerHeight * (atEnd ? 1 : READING_LINE);
  return (
    ids.findLast((id) => {
      const section = recipeSectionOf(id);
      return section !== null && section.getBoundingClientRect().top <= line;
    }) ?? null
  );
}

export function useRecipeSections(ids: RecipeSectionId[]): RecipeSections {
  const [startHidden, setStartHidden] = useState(false);
  const [current, setCurrent] = useState<RecipeSectionId | null>(null);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      setStartHidden(isStartHidden());
      setCurrent(currentSection(ids));
    };
    const queue = () => {
      if (frame === 0) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [ids]);

  return { startHidden, current };
}
