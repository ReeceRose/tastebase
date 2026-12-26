"use client";

import { ArrowLeft, ArrowRight, Check, ListChecks, X } from "lucide-react";
import { nanoid } from "nanoid";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { CookFinishForm } from "@/components/forms/cook-finish-form";
import { useSharesByDefault } from "@/components/layout/sharing-preference-provider";
import { LeaveCookingDialog } from "@/components/modals/leave-cooking-dialog";
import { CookStep } from "@/components/recipes/cook-step";
import { EndedTimers, RunningTimers } from "@/components/recipes/cook-timers";
import { IngredientList } from "@/components/recipes/ingredient-list";
import { PhotoStrip } from "@/components/recipes/photo-strip";
import { ScaledNote } from "@/components/recipes/scaled-note";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCookFinish } from "@/hooks/use-cook-finish";
import { useCookSession } from "@/hooks/use-cook-session";
import { useInertBackground } from "@/hooks/use-inert-background";
import { useIngredientTicks } from "@/hooks/use-ingredient-ticks";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { recordRecipeCook } from "@/lib/server-actions/recipe-cook-actions";
import {
  ButtonVariant,
  LeaveCookingReason,
  type MeasurementUnit,
  PhotoRole,
  type RecipeSwatch,
  type TemperatureUnit,
  WakeLockStatus,
} from "@/lib/types";
import type { RecipeView, TouchPoint } from "@/lib/types/cook-types";
import type { RecipeWithRelations } from "@/lib/types/recipe-types";
import { cn } from "@/lib/utils";
import { isBlankFinish } from "@/lib/utils/cook-finish";
import { servingsFactor } from "@/lib/utils/ingredient-scaling";
import { photosWithRole } from "@/lib/utils/photo-tags";
import { recipeViewHref } from "@/lib/utils/recipe-view";
import { matchStepIngredients } from "@/lib/utils/step-ingredients";
import { isDarkSwatch, swatchClasses } from "@/lib/utils/swatches";
import { swipeDirection } from "@/lib/utils/swipe";

interface CookModeProps {
  recipe: RecipeWithRelations;
  swatch: RecipeSwatch;
  view: RecipeView;
  measurementSystem: MeasurementUnit;
  temperatureUnit: TemperatureUnit;
}

const OPEN_DIALOG_SELECTOR = '[role="dialog"], [role="alertdialog"]';
const OWN_ARROW_KEYS_SELECTOR =
  'input:not([type="checkbox"]), textarea, select, video';
const OWN_SWIPE_SELECTOR = "[data-own-swipe], video, iframe";

const SCREEN_NOTES: Record<WakeLockStatus, string | null> = {
  [WakeLockStatus.PENDING]: null,
  [WakeLockStatus.ON]: "Screen stays on",
  [WakeLockStatus.UNAVAILABLE]: "Your screen may sleep",
};

export function CookMode({
  recipe,
  swatch,
  view,
  measurementSystem,
  temperatureUnit,
}: CookModeProps) {
  const router = useRouter();
  const sharesByDefault = useSharesByDefault();
  const classes = swatchClasses(swatch);
  const dark = isDarkSwatch(swatch);
  const steps = useMemo(
    () => [...recipe.instructions].sort((a, b) => a.stepNumber - b.stepNumber),
    [recipe.instructions],
  );
  const session = useCookSession(recipe.id, steps.length);
  const { index, go, running, ended, now } = session;
  const { finish: finished, begin, change, forget } = useCookFinish(recipe.id);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaveReason, setLeaveReason] = useState<LeaveCookingReason>(
    LeaveCookingReason.EXIT,
  );
  const [isFinishing, startFinishing] = useTransition();
  const { ticked, toggle } = useIngredientTicks(recipe.id);
  const screenNote = SCREEN_NOTES[useWakeLock(finished === null)];
  const layerRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const touchStart = useRef<TouchPoint | null>(null);
  useInertBackground(layerRef);

  const original = recipe.servings;
  const scaledTo =
    original && view.servings && view.servings !== original
      ? view.servings
      : null;
  const factor = servingsFactor(original, scaledTo ?? 0);
  const recipeHref = recipeViewHref(recipe.slug, view);

  const stepIngredients = useMemo(
    () =>
      matchStepIngredients(
        steps.map((item) => item.instruction),
        recipe.ingredients,
      ),
    [steps, recipe.ingredients],
  );

  const step = steps[index];
  const isLast = index === steps.length - 1;
  const ingredientPhotos = photosWithRole(recipe.images, PhotoRole.INGREDIENTS);
  const status = [
    steps.length > 0 ? `Step ${index + 1} of ${steps.length}` : "No steps yet",
    scaledTo ? `Scaled to ${scaledTo}` : null,
    screenNote,
  ]
    .filter(Boolean)
    .join(" · ");

  const askToLeave = (reason: LeaveCookingReason) => {
    setLeaveReason(reason);
    setLeaveOpen(true);
  };

  const leave = () => {
    session.dismissEnded();
    router.push(recipeHref);
  };

  const leaveFinished = () => {
    forget();
    router.push(recipeHref);
  };

  const exit = () => {
    if (finished) {
      if (isBlankFinish(finished)) leaveFinished();
      return;
    }
    if (running.length > 0) askToLeave(LeaveCookingReason.EXIT);
    else leave();
  };

  const record = () => {
    startFinishing(async () => {
      const result = await recordRecipeCook(recipe.id).catch(() => null);
      if (!result?.success || !result.cookedOn) {
        toast.error(
          result?.error ??
            "Couldn't mark this recipe as cooked. Check your connection and try again.",
        );
        return;
      }
      session.clear();
      begin({
        entryId: nanoid(),
        cookedOn: result.cookedOn,
        timesCooked: result.timesCooked,
        rating: null,
        content: "",
        photos: [],
        onlyMe: !recipe.isPublic || !sharesByDefault,
        savedAt: Date.now(),
      });
    });
  };

  const finish = () => {
    if (session.justMoved()) return;
    if (running.length > 0) askToLeave(LeaveCookingReason.FINISH);
    else record();
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new step starts at the top
  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [index]);

  const finishedShown = finished !== null;
  const exitRef = useRef(exit);
  useEffect(() => {
    exitRef.current = exit;
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (document.querySelector(OPEN_DIALOG_SELECTOR)) return;
      if (event.key === "Escape") exitRef.current();
      if (finishedShown) return;
      if (
        event.target instanceof Element &&
        event.target.closest(OWN_ARROW_KEYS_SELECTOR)
      ) {
        return;
      }
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, finishedShown]);

  const onTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    const target = event.target instanceof Element ? event.target : null;
    const touch = event.touches[0];
    const ours =
      event.touches.length === 1 &&
      target !== null &&
      event.currentTarget.contains(target) &&
      !target.closest(OWN_SWIPE_SELECTOR);
    touchStart.current = ours ? { x: touch.clientX, y: touch.clientY } : null;
  };

  const onTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    if (!start || !touch) return;
    const direction = swipeDirection(start, {
      x: touch.clientX,
      y: touch.clientY,
    });
    if (direction !== 0) go(direction);
  };

  const endedTimers = (
    <EndedTimers timers={ended} now={now} onDismiss={session.removeTimer} />
  );

  return (
    <div
      ref={layerRef}
      className="fixed inset-0 z-50 flex flex-col bg-background"
    >
      {finished ? (
        <CookFinishForm
          recipeId={recipe.id}
          recipeTitle={recipe.title}
          swatch={swatch}
          finish={finished}
          onChange={change}
          onDone={leaveFinished}
        />
      ) : (
        <>
          <header
            className={cn("px-4 pt-4 pb-3 sm:px-8", classes.bg, classes.fg)}
          >
            <div className="flex items-center gap-3">
              <Link
                href={recipeHref}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  exit();
                }}
                aria-label="Leave cook mode"
                className="grid size-11 shrink-0 place-items-center rounded-full outline-none hover:bg-black/10 focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                <X className="size-5" />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-extrabold tracking-[-0.02em]">
                  {recipe.title}
                </p>
                <p className="text-meta">{status}</p>
              </div>
              <Button
                variant={ButtonVariant.SECONDARY}
                onClick={() => setDrawerOpen(true)}
                aria-label="Ingredients"
              >
                <ListChecks className="size-5" />
                <span className="hidden sm:inline">Ingredients</span>
              </Button>
            </div>
            <ol className="mt-3 flex gap-1" aria-hidden>
              {steps.map((item, position) => (
                <li
                  key={item.id}
                  className={cn(
                    "h-1.5 flex-1 rounded-full transition-colors duration-200",
                    position <= index
                      ? dark
                        ? "bg-white"
                        : "bg-ink-fixed"
                      : dark
                        ? "bg-white/30"
                        : "bg-black/15",
                  )}
                />
              ))}
            </ol>
          </header>

          {session.resumed && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-muted px-5 py-2 text-meta"
            >
              Picked up at step {index + 1}, where you left off.
              <Button
                variant={ButtonVariant.OUTLINE}
                size="sm"
                onClick={() => session.goTo(0)}
              >
                Start from step 1
              </Button>
            </div>
          )}

          <main
            ref={mainRef}
            className="flex flex-1 flex-col overflow-y-auto px-5 py-8 sm:px-10 lg:px-20"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            onTouchCancel={() => {
              touchStart.current = null;
            }}
          >
            {step ? (
              <CookStep
                recipe={recipe}
                step={step}
                index={index}
                isLast={isLast}
                swatch={swatch}
                temperatureUnit={temperatureUnit}
                ingredients={stepIngredients[index] ?? []}
                factor={factor}
                scaledTo={scaledTo}
                system={measurementSystem}
                ticked={ticked}
                onToggle={toggle}
                timer={
                  running.find((timer) => timer.stepId === step.id) ?? null
                }
                now={now}
                onStartTimer={session.startTimer}
                onCancelTimer={session.removeTimer}
              />
            ) : (
              <p className="mx-auto max-w-xl text-center text-lead text-muted-foreground">
                This recipe has no steps written down yet. Add some from the
                editor.
              </p>
            )}
          </main>

          {(ended.length > 0 || running.length > 0) && (
            <div className="mx-auto w-full max-w-3xl space-y-2 px-5 py-2">
              {endedTimers}
              <RunningTimers
                timers={running.filter((timer) => timer.stepId !== step?.id)}
                now={now}
              />
            </div>
          )}

          <footer className="flex gap-3 border-t-2 border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8">
            <Button
              variant={ButtonVariant.OUTLINE}
              size="lg"
              onClick={() => go(-1)}
              disabled={index === 0}
              className="flex-1 sm:flex-none"
            >
              <ArrowLeft className="size-5" />
              Back
            </Button>
            {isLast || steps.length === 0 ? (
              <Button
                size="lg"
                onClick={finish}
                disabled={isFinishing}
                className="flex-[2] sm:ml-auto sm:flex-none"
              >
                <Check className="size-5" />
                {isFinishing ? "Saving…" : "Finish cooking"}
              </Button>
            ) : (
              <Button
                size="lg"
                onClick={() => go(1)}
                className="flex-[2] sm:ml-auto sm:flex-none"
              >
                Next step
                <ArrowRight className="size-5" />
              </Button>
            )}
          </footer>

          <LeaveCookingDialog
            open={leaveOpen}
            reason={leaveReason}
            timerCount={running.length}
            onOpenChange={setLeaveOpen}
            onConfirm={
              leaveReason === LeaveCookingReason.FINISH ? record : leave
            }
          />

          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetContent
              side="right"
              className="w-full overflow-y-auto p-6 sm:max-w-md"
            >
              <SheetTitle>Ingredients</SheetTitle>
              <SheetDescription className="sr-only">
                Tick ingredients off as you use them.
              </SheetDescription>
              {endedTimers}
              {original && scaledTo && (
                <ScaledNote original={original} servings={scaledTo} />
              )}
              {ingredientPhotos.length > 0 && (
                <PhotoStrip
                  images={ingredientPhotos}
                  title={`${recipe.title}, ingredients`}
                  minimum={1}
                  large
                  label="Ingredient photos"
                />
              )}
              <IngredientList
                ingredients={recipe.ingredients}
                factor={factor}
                system={measurementSystem}
                ticked={ticked}
                onToggle={toggle}
                large
                linksInNewTab
              />
            </SheetContent>
          </Sheet>
        </>
      )}
    </div>
  );
}
