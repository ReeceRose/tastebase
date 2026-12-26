import { IngredientPanel } from "@/components/cards/ingredient-panel";
import { RecipeDetailsPanel } from "@/components/cards/recipe-details-panel";
import { RecipeExtraNotesPanel } from "@/components/cards/recipe-extra-notes-panel";
import { RecipeHero } from "@/components/cards/recipe-hero";
import { RecipeNutritionPanel } from "@/components/cards/recipe-nutrition-panel";
import { RecipePinnedNote } from "@/components/cards/recipe-pinned-note";
import { RecipeUsedInPanel } from "@/components/cards/recipe-used-in-panel";
import { RecipeVideoPanel } from "@/components/cards/recipe-video-panel";
import { RecipeHouseFeed } from "@/components/lists/recipe-house-feed";
import { LibraryReturnLink } from "@/components/navigation/library-return";
import { RecipeJumpBar } from "@/components/navigation/recipe-jump-bar";
import { InstructionSteps } from "@/components/recipes/instruction-steps";
import { PhotoStrip } from "@/components/recipes/photo-strip";
import {
  type MeasurementUnit,
  PhotoRole,
  RecipeSectionId,
  type TemperatureUnit,
} from "@/lib/types";
import type { HouseFeed } from "@/lib/types/house-feed-types";
import type { RecipeHistory } from "@/lib/types/journal-lookback-types";
import type { RecipeMenuOptionsResult } from "@/lib/types/menu-types";
import type {
  LinkedRecipe,
  RecipeCookSummary,
  RecipeListOption,
  RecipeWithRelations,
} from "@/lib/types/recipe-types";
import { findPinnedNote } from "@/lib/utils/house-feed";
import { photosWithRole } from "@/lib/utils/photo-tags";
import { averageRating } from "@/lib/utils/recipe-utils";
import { recipeWideVideos } from "@/lib/utils/recipe-videos";
import { resolveSwatch } from "@/lib/utils/swatches";
import {
  formatTotalTime,
  recipeTotalMinutes,
} from "@/lib/utils/time-formatting";

interface RecipePageProps {
  recipe: RecipeWithRelations;
  currentUserId: string;
  isFavourite: boolean;
  lists: RecipeListOption[];
  usedIn: LinkedRecipe[];
  cooks: RecipeCookSummary;
  menuOptions: RecipeMenuOptionsResult;
  feed: HouseFeed;
  history: RecipeHistory;
  openJournalComposer: boolean;
  measurementSystem: MeasurementUnit;
  temperatureUnit: TemperatureUnit;
}

export function RecipePage({
  recipe,
  currentUserId,
  isFavourite,
  lists,
  usedIn,
  cooks,
  menuOptions,
  feed,
  history,
  openJournalComposer,
  measurementSystem,
  temperatureUnit,
}: RecipePageProps) {
  const swatch = resolveSwatch(recipe.id, recipe.swatch);
  const own = recipe.author.id === currentUserId;
  const pinnedNote = findPinnedNote(recipe.notes);
  const stepCount = recipe.instructions.length;
  const ingredientPhotos = photosWithRole(recipe.images, PhotoRole.INGREDIENTS);
  const total = formatTotalTime(recipeTotalMinutes(recipe));
  const methodMeta = [
    stepCount > 0 ? `${stepCount} ${stepCount === 1 ? "step" : "steps"}` : null,
    total,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-5 pb-16 lg:pb-0">
      <LibraryReturnLink />

      <RecipeHero
        recipe={recipe}
        swatch={swatch}
        currentUserId={currentUserId}
        isFavourite={isFavourite}
        lists={lists}
        menuOptions={menuOptions}
        averageRating={averageRating(recipe)}
        cooks={cooks}
        preferredSystem={measurementSystem}
      />

      {pinnedNote && (
        <RecipePinnedNote
          note={pinnedNote}
          currentUserId={currentUserId}
          canPin={own}
        />
      )}

      <PhotoStrip images={recipe.images} title={recipe.title} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(300px,360px)_1fr] xl:grid-cols-[340px_1fr_280px]">
        <div className="lg:sticky lg:top-6 lg:flex lg:max-h-[calc(100dvh-3rem)] lg:flex-col">
          <IngredientPanel
            recipeId={recipe.id}
            recipeSlug={recipe.slug}
            recipeTitle={recipe.title}
            ingredients={recipe.ingredients}
            servings={recipe.servings}
            preferredSystem={measurementSystem}
          />
          {ingredientPhotos.length > 0 && (
            <div className="mt-3 shrink-0">
              <PhotoStrip
                images={ingredientPhotos}
                title={`${recipe.title}, ingredients`}
                minimum={1}
                label="Ingredient photos"
              />
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-8">
          <section
            aria-labelledby={RecipeSectionId.METHOD}
            className="space-y-3"
          >
            <div className="flex items-baseline justify-between gap-3 px-1">
              <h2 id={RecipeSectionId.METHOD} className="text-heading">
                Method
              </h2>
              {methodMeta && (
                <span className="text-meta text-muted-foreground">
                  {methodMeta}
                </span>
              )}
            </div>
            <InstructionSteps
              instructions={recipe.instructions}
              images={recipe.images}
              videos={recipe.videos}
              title={recipe.title}
              swatch={swatch}
              temperatureUnit={temperatureUnit}
            />
            <RecipeExtraNotesPanel notes={recipe.extraNotes} />
            <RecipeVideoPanel
              title={recipe.title}
              videoUrl={recipe.videoUrl}
              videos={recipeWideVideos(recipe.videos)}
            />
          </section>
          <RecipeHouseFeed
            recipe={{ id: recipe.id, slug: recipe.slug, title: recipe.title }}
            feed={feed}
            cooks={cooks}
            history={history}
            currentUserId={currentUserId}
            canPin={own}
            openComposer={openJournalComposer}
          />
        </div>

        <aside className="space-y-4 lg:col-span-2 xl:col-span-1">
          <RecipeUsedInPanel recipes={usedIn} />
          <RecipeDetailsPanel recipe={recipe} />
          <RecipeNutritionPanel nutrition={recipe.nutrition} />
        </aside>
      </div>

      <RecipeJumpBar slug={recipe.slug} hasSteps={stepCount > 0} />
    </div>
  );
}
