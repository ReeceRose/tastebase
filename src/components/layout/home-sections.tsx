import { Plus } from "lucide-react";
import Link from "next/link";
import { DinnerPickCard } from "@/components/cards/dinner-pick-card";
import { NextMenuStrip } from "@/components/cards/next-menu-strip";
import { HouseActivity } from "@/components/lists/house-activity";
import { RecipeRowList } from "@/components/lists/recipe-row-list";
import { RecipeTileGrid } from "@/components/lists/recipe-tile-grid";
import { MorePicksLink } from "@/components/navigation/more-picks-link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadError } from "@/components/ui/load-error";
import {
  getDinnerPicks,
  getForgottenRecipes,
  getHouseActivity,
  getLatestFromHouse,
  getNextMenu,
  getRecentlyOpened,
} from "@/lib/server-actions/home-actions";
import { ButtonVariant } from "@/lib/types";
import { DINNER_PICK_COUNT, picksHref } from "@/lib/utils/dinner-picks";

interface HomeSectionProps {
  currentUserId: string;
}

interface PicksSectionProps extends HomeSectionProps {
  picksRound: number;
}

export async function NextMenuSection() {
  const menu = await getNextMenu();
  if (!menu) return null;
  return <NextMenuStrip key={`${menu.id}-${menu.today}`} menu={menu} />;
}

export async function DinnerPicksSection({
  currentUserId,
  picksRound,
}: PicksSectionProps) {
  const { picks, today, nextRound, recipeCount, error } =
    await getDinnerPicks(picksRound);

  if (error) return <LoadError message={error} />;

  if (picks.length === 0) {
    return (
      <EmptyState
        title="Your collection is empty"
        description="Paste a link to a recipe you love, snap a cookbook page, or type one in. Everyone in your house will be able to see it."
        action={
          <Button variant={ButtonVariant.ACCENT} size="lg" asChild>
            <Link href="/recipes/new">
              <Plus className="size-5" strokeWidth={2.5} />
              Add your first recipe
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <section aria-labelledby="dinner-picks-title" className="space-y-4">
      <h2 id="dinner-picks-title" className="text-heading">
        What's for dinner?
      </h2>
      <ul
        aria-live="polite"
        className="grid grid-cols-1 gap-3 md:auto-cols-fr md:grid-flow-col md:grid-cols-none md:gap-4"
      >
        {picks.map((pick) => (
          <li key={pick.recipe.id}>
            <DinnerPickCard
              pick={pick}
              currentUserId={currentUserId}
              today={today}
            />
          </li>
        ))}
      </ul>
      {nextRound !== null && (
        <MorePicksLink
          href={picksHref(nextRound)}
          label={
            recipeCount >= DINNER_PICK_COUNT * 2
              ? "Show me three others"
              : "Show me others"
          }
        />
      )}
    </section>
  );
}

export async function HouseRecipesSection({
  currentUserId,
  picksRound,
}: PicksSectionProps) {
  const { recipes, error } = await getLatestFromHouse(8, picksRound);
  if (error) return <LoadError message={error} />;
  if (recipes.length === 0) return null;

  const fromOthers = recipes.some(
    (recipe) => recipe.author.id !== currentUserId,
  );

  return (
    <section aria-labelledby="house-recipes-title" className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="house-recipes-title" className="text-heading">
          {fromOthers ? "New in the house" : "Latest in your collection"}
        </h2>
        <Link
          href="/recipes"
          className="text-meta underline decoration-2 underline-offset-4 outline-none hover:decoration-accent focus-visible:decoration-accent"
        >
          See all recipes
        </Link>
      </div>
      <RecipeTileGrid recipes={recipes} currentUserId={currentUserId} />
    </section>
  );
}

export async function RecentlyOpenedSection({
  currentUserId,
}: HomeSectionProps) {
  const { recipes, error } = await getRecentlyOpened(6);

  return (
    <section
      aria-labelledby="recently-opened-title"
      className="rounded-tile bg-card p-6"
    >
      <h2 id="recently-opened-title" className="mb-3 text-heading">
        Pick up where you left off
      </h2>
      {error && <LoadError message={error} />}
      {recipes.length > 0 && (
        <RecipeRowList
          recipes={recipes}
          currentUserId={currentUserId}
          showLastViewed
        />
      )}
      {!error && recipes.length === 0 && (
        <p className="text-muted-foreground">
          Recipes you open will show up here so you can get back to them
          quickly.
        </p>
      )}
    </section>
  );
}

export async function HouseActivitySection() {
  const activity = await getHouseActivity(4, 4);
  if (activity.livesAlone) return null;

  return (
    <section aria-labelledby="house-activity-title" className="space-y-4">
      <h2 id="house-activity-title" className="text-heading">
        Around the house
      </h2>
      {activity.error ? (
        <LoadError message={activity.error} />
      ) : (
        <HouseActivity activity={activity} />
      )}
    </section>
  );
}

export async function ForgottenRecipesSection({
  currentUserId,
}: HomeSectionProps) {
  const recipes = await getForgottenRecipes(5);
  if (recipes.length === 0) return null;

  return (
    <section
      aria-labelledby="forgotten-title"
      className="rounded-tile bg-card p-6"
    >
      <h2 id="forgotten-title" className="mb-3 text-heading">
        Not made in a while
      </h2>
      <RecipeRowList
        recipes={recipes}
        currentUserId={currentUserId}
        showElapsed
      />
    </section>
  );
}
