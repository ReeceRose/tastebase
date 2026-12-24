"use client";

import { useEffect, useState } from "react";

// How far below its resting place a section can be and still be the current one.
const ACTIVATION_SLACK = 48;

export function useActiveSection<T extends string>(ids: T[]): T | null {
  const [active, setActive] = useState<T | null>(ids[0] ?? null);
  const key = ids.join(",");

  useEffect(() => {
    const sectionIds = key.split(",") as T[];
    let frame = 0;

    const update = () => {
      frame = 0;
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;
      if (atBottom) {
        setActive(sectionIds[sectionIds.length - 1] ?? null);
        return;
      }
      let current = sectionIds[0] ?? null;
      for (const id of sectionIds) {
        const element = document.getElementById(id);
        if (!element) continue;
        const restingTop =
          parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
        if (
          element.getBoundingClientRect().top <=
          restingTop + ACTIVATION_SLACK
        ) {
          current = id;
        }
      }
      setActive(current);
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [key]);

  return active;
}
