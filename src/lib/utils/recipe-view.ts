import { MeasurementUnit } from "@/lib/types";
import type { RecipeView } from "@/lib/types/cook-types";

export const MAX_SCALED_SERVINGS = 500;

const SERVINGS_PARAM = "servings";
const UNITS_PARAM = "units";

export function parseServingsParam(value: string | null): number | null {
  if (!value || !/^\d{1,3}$/.test(value)) return null;
  const servings = parseInt(value, 10);
  return servings >= 1 && servings <= MAX_SCALED_SERVINGS ? servings : null;
}

export function parseUnitsParam(value: string | null): MeasurementUnit | null {
  if (value === MeasurementUnit.METRIC) return MeasurementUnit.METRIC;
  if (value === MeasurementUnit.IMPERIAL) return MeasurementUnit.IMPERIAL;
  return null;
}

export function parseRecipeView(query: string): RecipeView {
  const params = new URLSearchParams(query);
  return {
    servings: parseServingsParam(params.get(SERVINGS_PARAM)),
    units: parseUnitsParam(params.get(UNITS_PARAM)),
  };
}

// Other parameters stay as they are, so a link's own options survive.
export function withRecipeView(query: string, view: RecipeView): string {
  const params = new URLSearchParams(query);
  params.delete(SERVINGS_PARAM);
  params.delete(UNITS_PARAM);
  if (view.servings) params.set(SERVINGS_PARAM, String(view.servings));
  if (view.units) params.set(UNITS_PARAM, view.units);
  const next = params.toString();
  return next ? `?${next}` : "";
}

export function recipeViewHref(slug: string, view: RecipeView): string {
  return `/recipes/${slug}${withRecipeView("", view)}`;
}

export function cookModeHref(slug: string, view: RecipeView): string {
  return `/recipes/${slug}/cook${withRecipeView("", view)}`;
}
