import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ShoppingLoadFailed } from "@/components/cards/shopping-load-failed";
import { RecipeShoppingView } from "@/components/layout/recipe-shopping-view";
import { ShoppingViewSkeleton } from "@/components/skeletons/shopping-view-skeleton";
import { auth } from "@/lib/auth/auth";
import { getRecipeShopping } from "@/lib/server-actions/recipe-shopping-actions";
import type { MeasurementUnit } from "@/lib/types";
import type { RecipeView } from "@/lib/types/cook-types";
import {
  parseServingsParam,
  parseUnitsParam,
  recipeViewHref,
} from "@/lib/utils/recipe-view";
import { measurementSystemFor } from "@/lib/utils/user-preferences";

interface RecipeShoppingRouteProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    servings?: string | string[];
    units?: string | string[];
  }>;
}

interface RecipeShoppingContentProps {
  slug: string;
  view: RecipeView;
  preferredSystem: MeasurementUnit;
}

async function RecipeShoppingContent({
  slug,
  view,
  preferredSystem,
}: RecipeShoppingContentProps) {
  const backHref = recipeViewHref(slug, {
    servings: view.servings,
    units: view.units === preferredSystem ? null : view.units,
  });
  const result = await getRecipeShopping(slug);
  if (!result.success) {
    return (
      <ShoppingLoadFailed backHref={backHref} backLabel="Back to recipe" />
    );
  }
  if (!result.data) notFound();

  return (
    <RecipeShoppingView
      key={result.data.recipe.id}
      shopping={result.data}
      chosenServings={view.servings}
      system={view.units ?? preferredSystem}
      backHref={backHref}
    />
  );
}

export async function generateMetadata({ params }: RecipeShoppingRouteProps) {
  const { slug } = await params;
  const result = await getRecipeShopping(slug);
  return {
    title:
      result.success && result.data
        ? `Shopping for ${result.data.recipe.title} | Tastebase`
        : "Shopping list | Tastebase",
  };
}

function single(value: string | string[] | null): string | null {
  return Array.isArray(value) ? null : value;
}

export default async function RecipeShoppingRoute({
  params,
  searchParams,
}: RecipeShoppingRouteProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/auth/sign-in");
  }

  const { slug } = await params;
  const { servings, units } = await searchParams;

  return (
    <Suspense fallback={<ShoppingViewSkeleton />}>
      <RecipeShoppingContent
        slug={slug}
        view={{
          servings: parseServingsParam(single(servings ?? null)),
          units: parseUnitsParam(single(units ?? null)),
        }}
        preferredSystem={measurementSystemFor(
          session.user.preferredWeightUnit ?? null,
        )}
      />
    </Suspense>
  );
}
