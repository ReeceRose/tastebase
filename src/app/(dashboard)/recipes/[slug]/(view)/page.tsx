import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { Suspense } from "react";
import { RecipeJsonLd } from "@/components/layout/recipe-json-ld";
import { RecipePage } from "@/components/layout/recipe-page";
import { RecipeDetailSkeleton } from "@/components/skeletons/recipe-detail-skeleton";
import { auth } from "@/lib/auth/auth";
import { getRecipeJournal } from "@/lib/server-actions/journal-actions";
import { getRecipeHistory } from "@/lib/server-actions/journal-lookback-actions";
import { getRecipesUsing } from "@/lib/server-actions/linked-recipe-actions";
import { getRecipeBySlug } from "@/lib/server-actions/recipe-actions";
import { getRecipeCookSummary } from "@/lib/server-actions/recipe-cook-actions";
import { getRecipeFavoriteStatus } from "@/lib/server-actions/recipe-favorites-actions";
import { getRecipeListOptions } from "@/lib/server-actions/recipe-list-actions";
import { getRecipeMenuOptions } from "@/lib/server-actions/recipe-menu-actions";
import { trackRecipeView } from "@/lib/server-actions/recipe-tracking-actions";
import { MeasurementUnit, TemperatureUnit } from "@/lib/types";
import { buildHouseFeed } from "@/lib/utils/house-feed";
import { parseJournalPage } from "@/lib/utils/journal";
import { requestOrigin } from "@/lib/utils/recipe-json-ld";
import { getRequestTimeZone } from "@/lib/utils/request-time-zone";
import { recheckRecipeVideoEmbeds } from "@/lib/video-embeds/recheck-embeds";

interface RecipeDetailPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    log?: string | string[];
    feed?: string | string[];
  }>;
}

interface RecipeDetailContentProps {
  recipeSlug: string;
  currentUserId: string;
  measurementSystem: MeasurementUnit;
  temperatureUnit: TemperatureUnit;
  origin: string;
  openJournalComposer: boolean;
  feedPage: number;
}

async function RecipeDetailContent({
  recipeSlug,
  currentUserId,
  measurementSystem,
  temperatureUnit,
  origin,
  openJournalComposer,
  feedPage,
}: RecipeDetailContentProps) {
  const result = await getRecipeBySlug(recipeSlug);

  if (!result.success || !result.data) {
    if (result.error === "Recipe not found") {
      notFound();
    }
    throw new Error(result.error || "Failed to load recipe");
  }

  const videos = result.data.videos;
  after(() => recheckRecipeVideoEmbeds(videos));

  const [
    favoriteStatus,
    cooks,
    lists,
    usedIn,
    journal,
    history,
    menuOptions,
    zone,
  ] = await Promise.all([
    getRecipeFavoriteStatus(result.data.id).catch(() => undefined),
    getRecipeCookSummary(result.data.id).catch(() => undefined),
    getRecipeListOptions(result.data.id).catch(() => undefined),
    getRecipesUsing(result.data.id).catch(() => undefined),
    getRecipeJournal(result.data.id, feedPage).catch(() => undefined),
    getRecipeHistory(result.data.id).catch(() => undefined),
    getRecipeMenuOptions(result.data.id).catch(() => undefined),
    getRequestTimeZone(),
    trackRecipeView(result.data.id).catch(() => undefined),
  ]);

  return (
    <>
      <RecipeJsonLd recipe={result.data} origin={origin} />
      <RecipePage
        recipe={result.data}
        currentUserId={currentUserId}
        isFavourite={favoriteStatus?.data?.isFavorited ?? false}
        lists={lists ?? []}
        usedIn={usedIn?.recipes ?? []}
        cooks={
          cooks ?? {
            count: 0,
            people: 0,
            lastCookedAt: null,
            lastCookedBy: null,
          }
        }
        menuOptions={
          menuOptions ?? { menus: [], error: "Your menus didn't load" }
        }
        feed={{
          items: buildHouseFeed(
            journal?.entries ?? [],
            result.data.notes,
            journal?.hasMore ?? false,
            zone,
          ),
          page: feedPage,
          hasMore: journal?.hasMore ?? false,
          error: journal
            ? journal.error
            : "The cook log didn't load. Try again.",
        }}
        history={
          history ?? { count: 0, firstAt: null, lastAt: null, ratings: [] }
        }
        openJournalComposer={openJournalComposer}
        measurementSystem={measurementSystem}
        temperatureUnit={temperatureUnit}
      />
    </>
  );
}

export default async function RecipeDetailPage({
  params,
  searchParams,
}: RecipeDetailPageProps) {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user) {
    redirect("/auth/sign-in");
  }

  const { slug } = await params;
  const { log, feed } = await searchParams;
  const measurementSystem =
    session.user.preferredWeightUnit === MeasurementUnit.METRIC
      ? MeasurementUnit.METRIC
      : MeasurementUnit.IMPERIAL;
  const temperatureUnit =
    session.user.preferredTemperatureUnit === TemperatureUnit.CELSIUS
      ? TemperatureUnit.CELSIUS
      : TemperatureUnit.FAHRENHEIT;

  return (
    <Suspense fallback={<RecipeDetailSkeleton />}>
      <RecipeDetailContent
        recipeSlug={slug}
        currentUserId={session.user.id}
        measurementSystem={measurementSystem}
        temperatureUnit={temperatureUnit}
        origin={requestOrigin(requestHeaders)}
        openJournalComposer={log === "1"}
        feedPage={parseJournalPage(typeof feed === "string" ? feed : null)}
      />
    </Suspense>
  );
}

export async function generateMetadata({ params }: RecipeDetailPageProps) {
  const { slug } = await params;
  const result = await getRecipeBySlug(slug);

  if (!result.success || !result.data) {
    return {
      title: "Recipe Not Found",
      description: "The requested recipe could not be found.",
    };
  }

  const recipe = result.data;

  return {
    title: `${recipe.title} - Tastebase`,
    description:
      recipe.description ||
      `Discover this delicious ${recipe.title} recipe with ${recipe.ingredients?.length || 0} ingredients and ${recipe.instructions?.length || 0} steps.`,
    openGraph: {
      title: recipe.title,
      description: recipe.description || `A delicious ${recipe.title} recipe`,
      images:
        recipe.images
          ?.filter((img) => img.isHero)
          .map((img) => ({
            url: `/api/recipes/images/${img.filename}`,
            width: img.width || 800,
            height: img.height || 600,
            alt: img.altText || recipe.title,
          })) || [],
    },
  };
}
