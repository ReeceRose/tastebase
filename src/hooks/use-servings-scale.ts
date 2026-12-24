"use client";

import { useState } from "react";
import { servingsFactor } from "@/lib/utils/ingredient-scaling";
import { MAX_SCALED_SERVINGS } from "@/lib/utils/recipe-view";

export function servingsScale(
  original: number | null,
  chosen: number | null,
  onChange: (servings: number | null) => void,
) {
  const base = original && original > 0 ? original : null;
  const servings = base === null ? 1 : (chosen ?? base);
  const step = base && base >= 8 ? 2 : 1;
  const change = (next: number) => onChange(next === base ? null : next);

  return {
    canScale: base !== null,
    servings,
    original: base,
    factor: servingsFactor(base, servings),
    isScaled: base !== null && servings !== base,
    increase: () => change(Math.min(MAX_SCALED_SERVINGS, servings + step)),
    decrease: () => change(Math.max(1, servings - step)),
    reset: () => onChange(null),
  };
}

export function useServingsScale(original: number | null) {
  const [chosen, setChosen] = useState<number | null>(null);
  return servingsScale(original, chosen, setChosen);
}
