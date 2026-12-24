"use client";

import { ServingsStepper } from "@/components/forms/servings-stepper";
import { RecipeShopping } from "@/components/modals/recipe-shopping";
import { IngredientList } from "@/components/recipes/ingredient-list";
import { ScaledNote } from "@/components/recipes/scaled-note";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useIngredientTicks } from "@/hooks/use-ingredient-ticks";
import { useRecipeView } from "@/hooks/use-recipe-view";
import { servingsScale } from "@/hooks/use-servings-scale";
import { MeasurementUnit } from "@/lib/types";
import type { RecipeIngredient } from "@/lib/types/recipe-types";

interface IngredientPanelProps {
  recipeId: string;
  recipeSlug: string;
  recipeTitle: string;
  ingredients: RecipeIngredient[];
  servings: number | null;
  preferredSystem: MeasurementUnit;
}

const UNIT_OPTIONS = [
  { value: MeasurementUnit.METRIC, label: "Metric" },
  { value: MeasurementUnit.IMPERIAL, label: "Imperial" },
];

export function IngredientPanel({
  recipeId,
  recipeSlug,
  recipeTitle,
  ingredients,
  servings,
  preferredSystem,
}: IngredientPanelProps) {
  const { view, update } = useRecipeView();
  const scale = servingsScale(servings, view.servings, (next) =>
    update({ servings: next }),
  );
  const { ticked, toggle, reset } = useIngredientTicks(recipeId);
  const system = view.units ?? preferredSystem;

  return (
    <section
      aria-labelledby="ingredients-title"
      className="rounded-tile bg-card p-5 sm:p-6 lg:flex lg:min-h-0 lg:flex-col"
    >
      <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 id="ingredients-title" className="text-heading">
          Ingredients
        </h2>
        {scale.canScale && (
          <ServingsStepper
            servings={scale.servings}
            onDecrease={scale.decrease}
            onIncrease={scale.increase}
          />
        )}
      </div>

      <div className="lg:-mx-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:px-1 lg:py-1">
        {scale.isScaled && scale.original && (
          <div className="mb-4">
            <ScaledNote original={scale.original} servings={scale.servings} />
          </div>
        )}

        {ingredients.length === 0 ? (
          <p className="text-muted-foreground">No ingredients listed yet.</p>
        ) : (
          <IngredientList
            ingredients={ingredients}
            factor={scale.factor}
            system={system}
            ticked={ticked}
            onToggle={toggle}
          />
        )}
      </div>

      <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t-2 border-background pt-4">
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            label="Units"
            options={UNIT_OPTIONS}
            value={system}
            onValueChange={(value) =>
              update({
                units:
                  value === preferredSystem ? null : (value as MeasurementUnit),
              })
            }
            className="h-9"
          />
          {ingredients.length > 0 && (
            <RecipeShopping
              slug={recipeSlug}
              title={recipeTitle}
              servings={scale.canScale ? scale.servings : null}
              factor={scale.factor}
              system={system}
            />
          )}
        </div>
        <div className="flex gap-3 text-meta">
          {scale.isScaled && (
            <button
              type="button"
              onClick={scale.reset}
              className="underline decoration-2 underline-offset-4 outline-none hover:decoration-accent focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              Back to {scale.original}
            </button>
          )}
          {ticked.size > 0 && (
            <button
              type="button"
              onClick={reset}
              className="underline decoration-2 underline-offset-4 outline-none hover:decoration-accent focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              Untick all
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
