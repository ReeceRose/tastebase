"use client";

import { TimerReset } from "lucide-react";
import { IngredientList } from "@/components/recipes/ingredient-list";
import { PhotoStrip } from "@/components/recipes/photo-strip";
import { RecipeVideoItem } from "@/components/recipes/recipe-video-item";
import { Button } from "@/components/ui/button";
import { formatCountdown } from "@/hooks/use-step-timers";
import {
  ButtonVariant,
  type MeasurementUnit,
  PhotoRole,
  type RecipeSwatch,
  type TemperatureUnit,
} from "@/lib/types";
import type {
  RecipeIngredient,
  RecipeInstruction,
  RecipeWithRelations,
  StepTimer,
} from "@/lib/types/recipe-types";
import { cn } from "@/lib/utils";
import { convertTemperaturesInText } from "@/lib/utils/ingredient-scaling";
import { photosForStep, photosWithRole } from "@/lib/utils/photo-tags";
import { videosForStep } from "@/lib/utils/recipe-videos";
import { swatchClasses } from "@/lib/utils/swatches";
import { formatTotalTime } from "@/lib/utils/time-formatting";
import { formatTemperatureForDisplay } from "@/lib/utils/unit-conversions";

interface CookStepProps {
  recipe: RecipeWithRelations;
  step: RecipeInstruction;
  index: number;
  isLast: boolean;
  swatch: RecipeSwatch;
  temperatureUnit: TemperatureUnit;
  ingredients: RecipeIngredient[];
  factor: number;
  scaledTo: number | null;
  system: MeasurementUnit;
  ticked: Set<string>;
  onToggle: (ingredientId: string) => void;
  timer: StepTimer | null;
  now: number;
  onStartTimer: (stepId: string, label: string, minutes: number) => void;
  onCancelTimer: (stepId: string) => void;
}

export function CookStep({
  recipe,
  step,
  index,
  isLast,
  swatch,
  temperatureUnit,
  ingredients,
  factor,
  scaledTo,
  system,
  ticked,
  onToggle,
  timer,
  now,
  onStartTimer,
  onCancelTimer,
}: CookStepProps) {
  const classes = swatchClasses(swatch);
  const photos = photosForStep(recipe.images, step.stepNumber);
  const videos = videosForStep(recipe.videos, step.stepNumber);
  const ingredientPhotos =
    index === 0 ? photosWithRole(recipe.images, PhotoRole.INGREDIENTS) : [];
  const finishedPhotos = isLast
    ? photosWithRole(recipe.images, PhotoRole.FINISHED)
    : [];
  const minutes = step.timeMinutes || null;
  const temperature = step.temperature
    ? formatTemperatureForDisplay(step.temperature, temperatureUnit)
    : null;

  return (
    <div className="mx-auto w-full max-w-3xl" aria-live="polite">
      <span
        className={cn(
          "grid size-16 place-items-center rounded-full text-3xl font-extrabold",
          classes.bg,
          classes.fg,
        )}
      >
        {index + 1}
      </span>
      <p className="mt-6 text-[28px] leading-[1.2] font-semibold tracking-[-0.015em] sm:text-[38px]">
        {convertTemperaturesInText(step.instruction, temperatureUnit)}
      </p>
      {step.notes && (
        <p className="mt-4 text-lead text-muted-foreground">{step.notes}</p>
      )}
      {scaledTo !== null && (
        <p role="note" className="mt-4 text-meta text-muted-foreground">
          Scaled to {scaledTo}. Amounts in the method aren't scaled.
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {temperature && (
          <span className="rounded-full bg-card px-4 py-2 text-lead font-extrabold tabular">
            {temperature}
          </span>
        )}
        {minutes && !timer && (
          <Button
            variant={ButtonVariant.ACCENT}
            size="lg"
            onClick={() => onStartTimer(step.id, `step ${index + 1}`, minutes)}
          >
            Start {formatTotalTime(minutes)} timer
          </Button>
        )}
        {timer && (
          <div className="flex items-center gap-2 rounded-full bg-accent py-1.5 pr-1.5 pl-5 text-accent-foreground">
            <span
              className="text-2xl font-extrabold tabular"
              role="timer"
              aria-live="off"
            >
              {formatCountdown(timer.endsAt - now)}
            </span>
            <button
              type="button"
              onClick={() => onCancelTimer(step.id)}
              aria-label="Cancel timer"
              className="grid size-10 place-items-center rounded-full bg-black/10 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <TimerReset className="size-5" />
            </button>
          </div>
        )}
      </div>

      {ingredientPhotos.length > 0 && (
        <section aria-label="Ingredients to gather" className="mt-8 space-y-3">
          <h2 className="text-meta text-muted-foreground">
            Gather your ingredients
          </h2>
          <PhotoStrip
            images={ingredientPhotos}
            title={`${recipe.title}, ingredients`}
            minimum={1}
            large
            label="Ingredient photos"
          />
        </section>
      )}

      {photos.length > 0 && (
        <div className="mt-8">
          <PhotoStrip
            key={step.id}
            images={photos}
            title={`${recipe.title}, step ${index + 1}`}
            minimum={1}
            large
            label="Photos for this step"
          />
        </div>
      )}

      {videos.length > 0 && (
        <ul
          key={step.id}
          className={cn(
            "mt-8 grid gap-3",
            videos.length > 1 && "sm:grid-cols-2",
          )}
          aria-label="Videos for this step"
        >
          {videos.map((video) => (
            <li key={video.id}>
              <RecipeVideoItem
                video={video}
                title={`Step ${index + 1} video`}
                clip
              />
            </li>
          ))}
        </ul>
      )}

      {ingredients.length > 0 && (
        <section
          aria-label="Ingredients for this step"
          className="mt-8 rounded-tile bg-card p-5 sm:p-6"
        >
          <h2 className="mb-1 text-meta text-muted-foreground">
            For this step
          </h2>
          <IngredientList
            ingredients={ingredients}
            factor={factor}
            system={system}
            ticked={ticked}
            onToggle={onToggle}
            large
            linksInNewTab
          />
        </section>
      )}

      {finishedPhotos.length > 0 && (
        <section aria-label="What you're aiming for" className="mt-8 space-y-3">
          <h2 className="text-meta text-muted-foreground">
            What you're aiming for
          </h2>
          <PhotoStrip
            images={finishedPhotos}
            title={`${recipe.title}, finished`}
            minimum={1}
            large
            label="Finished dish photos"
          />
        </section>
      )}
    </div>
  );
}
