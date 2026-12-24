"use client";

import { type RefObject, useEffect, useRef } from "react";

// Shares a sticky bar's height with its container as --sticky-bar-height, so
// sections can stop below it however many lines it wraps to.
export function useStickyBarHeight(): RefObject<HTMLDivElement | null> {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    const container = bar?.parentElement;
    if (!bar || !container) return;
    const observer = new ResizeObserver(() => {
      container.style.setProperty(
        "--sticky-bar-height",
        `${bar.offsetHeight}px`,
      );
    });
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  return barRef;
}
