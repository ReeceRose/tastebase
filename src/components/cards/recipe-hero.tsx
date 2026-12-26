import { Pencil } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { RecipeHeroDescription } from "@/components/cards/recipe-hero-description";
import { FavouriteButton } from "@/components/modals/favourite-button";
import { RecipeActionsMenu } from "@/components/modals/recipe-actions-menu";
import { RecipeAddMenu } from "@/components/modals/recipe-add-menu";
import { RecipeShortcuts } from "@/components/navigation/shortcut-actions";
import { StartCookingButton } from "@/components/navigation/start-cooking-button";
import { Button } from "@/components/ui/button";
import { CircleMotif } from "@/components/ui/circle-motif";
import { MemberAvatar } from "@/components/ui/member-avatar";
import {
  ButtonVariant,
  type MeasurementUnit,
  RecipeDifficulty,
  type RecipeSwatch,
} from "@/lib/types";
import type { RecipeMenuOptionsResult } from "@/lib/types/menu-types";
import type {
  RecipeCookSummary,
  RecipeListOption,
  RecipeWithRelations,
} from "@/lib/types/recipe-types";
import { cn } from "@/lib/utils";
import { START_COOKING_ID } from "@/lib/utils/recipe-sections";
import { linkedRecipesOf } from "@/lib/utils/recipe-utils";
import { isDarkSwatch, swatchClasses } from "@/lib/utils/swatches";
import {
  formatRelativeDay,
  formatTotalTime,
  recipeTotalMinutes,
} from "@/lib/utils/time-formatting";

interface RecipeHeroProps {
  recipe: RecipeWithRelations;
  swatch: RecipeSwatch;
  currentUserId: string;
  isFavourite: boolean;
  lists: RecipeListOption[];
  menuOptions: RecipeMenuOptionsResult;
  averageRating: number | null;
  cooks: RecipeCookSummary;
  preferredSystem: MeasurementUnit;
}

const DIFFICULTY_LABELS: Record<RecipeDifficulty, string> = {
  [RecipeDifficulty.EASY]: "Easy",
  [RecipeDifficulty.MEDIUM]: "Medium",
  [RecipeDifficulty.HARD]: "Takes effort",
};

function cookLine(
  cooks: RecipeCookSummary,
  currentUserId: string,
): string | null {
  if (cooks.count === 0 || !cooks.lastCookedAt || !cooks.lastCookedBy) {
    return null;
  }
  const times = cooks.count === 1 ? "once" : `${cooks.count} times`;
  const who =
    cooks.lastCookedBy.id === currentUserId ? "you" : cooks.lastCookedBy.name;
  return `Cooked ${times}, last by ${who} ${formatRelativeDay(cooks.lastCookedAt).toLowerCase()}`;
}

export function RecipeHero({
  recipe,
  swatch,
  currentUserId,
  isFavourite,
  lists,
  menuOptions,
  averageRating,
  cooks,
  preferredSystem,
}: RecipeHeroProps) {
  const classes = swatchClasses(swatch);
  const dark = isDarkSwatch(swatch);
  const own = recipe.author.id === currentUserId;
  const hero = recipe.images.find((image) => image.isHero) ?? recipe.images[0];
  const byline = own
    ? recipe.isPublic
      ? "Your recipe, shared with the house"
      : "Your recipe, only visible to you"
    : `${recipe.author.name}'s recipe`;

  const facts = [
    { label: "Prep", value: formatTotalTime(recipe.prepTimeMinutes) },
    { label: "Cook", value: formatTotalTime(recipe.cookTimeMinutes) },
    {
      label: "Total",
      value: recipe.totalTimeMinutes
        ? formatTotalTime(recipeTotalMinutes(recipe))
        : null,
    },
    {
      label: "Serves",
      value: recipe.servings ? String(recipe.servings) : null,
    },
    {
      label: "Difficulty",
      value: recipe.difficulty ? DIFFICULTY_LABELS[recipe.difficulty] : null,
    },
    {
      label: "Rating",
      value: averageRating ? `${averageRating.toFixed(1)} ★` : null,
    },
  ].filter((fact): fact is { label: string; value: string } =>
    Boolean(fact.value),
  );
  const quickFacts = [
    formatTotalTime(recipeTotalMinutes(recipe)),
    recipe.servings ? `Serves ${recipe.servings}` : null,
    recipe.difficulty ? DIFFICULTY_LABELS[recipe.difficulty] : null,
    averageRating ? `${averageRating.toFixed(1)} ★` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const cooked = cookLine(cooks, currentUserId);

  return (
    <section
      aria-labelledby="recipe-title"
      className={cn(
        "relative overflow-hidden rounded-hero",
        classes.bg,
        classes.fg,
      )}
    >
      <RecipeShortcuts slug={recipe.slug} canEdit={own} />
      {hero && (
        <div className="relative h-40 w-full sm:h-60 lg:hidden">
          <Image
            src={`/api/recipes/images/${hero.filename}`}
            alt={hero.altText || ""}
            fill
            priority
            sizes="100vw"
            className="object-cover"
            unoptimized
          />
        </div>
      )}

      <div className="relative grid gap-6 p-5 sm:p-8 lg:grid-cols-[1fr_300px] lg:p-10">
        <div className="relative z-10 min-w-0">
          <p className="flex items-center gap-2.5 text-meta">
            <MemberAvatar
              userId={recipe.author.id}
              name={recipe.author.name}
              decorative
              className="bg-white/85 text-ink-fixed"
            />
            {byline}
          </p>
          <h1
            id="recipe-title"
            className="mt-3 max-w-[14ch] wrap-break-word hyphens-auto text-[36px] min-[380px]:text-[44px] leading-[0.92] font-extrabold tracking-[-0.04em] sm:text-[56px] lg:mt-4 lg:text-hero"
          >
            {recipe.title}
          </h1>
          {quickFacts && (
            <p className="mt-3 text-body font-extrabold tabular lg:hidden">
              {quickFacts}
            </p>
          )}
          {recipe.description && (
            <RecipeHeroDescription text={recipe.description} />
          )}

          {facts.length > 0 && (
            <dl className="mt-6 hidden flex-wrap gap-2 lg:flex">
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className={cn(
                    "min-w-24 rounded-2xl px-4 py-2.5",
                    dark ? "bg-black/15" : "bg-black/10",
                  )}
                >
                  <dt className="text-caption">{fact.label}</dt>
                  <dd className="text-xl leading-tight font-extrabold tracking-[-0.02em] tabular">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {cooked && <p className="mt-3 hidden text-meta lg:block">{cooked}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-2.5 lg:mt-7">
            <div id={START_COOKING_ID}>
              <StartCookingButton slug={recipe.slug} />
            </div>
            <FavouriteButton
              recipeId={recipe.id}
              initialIsFavourite={isFavourite}
            />
            <RecipeAddMenu
              recipeId={recipe.id}
              initialLists={lists}
              menuOptions={menuOptions}
            />
            {own && (
              <Button
                variant={ButtonVariant.SECONDARY}
                size="lg"
                className="hidden sm:inline-flex"
                asChild
              >
                <Link href={`/recipes/${recipe.slug}/edit`}>
                  <Pencil className="size-4" />
                  Edit
                </Link>
              </Button>
            )}
            <RecipeActionsMenu
              recipeId={recipe.id}
              slug={recipe.slug}
              title={recipe.title}
              hasPhotos={recipe.images.length > 0}
              linkedRecipeTitles={linkedRecipesOf(recipe.ingredients).map(
                (linked) => linked.title,
              )}
              canEdit={own}
              canDelete={own}
              canUpdateFromSource={own && Boolean(recipe.sourceUrl)}
              cooks={cooks}
              currentUserId={currentUserId}
              preferredSystem={preferredSystem}
            />
          </div>
        </div>

        <div aria-hidden className="relative hidden lg:block">
          {hero ? (
            <div className="absolute -top-20 -right-20 size-[400px] overflow-hidden rounded-full ring-8 ring-white/25">
              <Image
                src={`/api/recipes/images/${hero.filename}`}
                alt=""
                fill
                priority
                sizes="400px"
                className="object-cover"
                unoptimized
              />
            </div>
          ) : (
            <>
              <CircleMotif
                className={cn("-top-24 -right-24 size-[380px]", classes.deep)}
              />
              <CircleMotif className="top-36 right-48 size-14 bg-white/30" />
              <CircleMotif className="top-10 right-28 size-10 bg-white/30" />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
