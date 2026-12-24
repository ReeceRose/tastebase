import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { CookMode } from "@/components/layout/cook-mode";
import { CookModeSkeleton } from "@/components/skeletons/cook-mode-skeleton";
import { auth } from "@/lib/auth/auth";
import { getRecipeBySlug } from "@/lib/server-actions/recipe-actions";
import { MeasurementUnit, TemperatureUnit } from "@/lib/types";
import type { RecipeView } from "@/lib/types/cook-types";
import { parseServingsParam, parseUnitsParam } from "@/lib/utils/recipe-view";
import { resolveSwatch } from "@/lib/utils/swatches";

interface CookPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    servings?: string | string[];
    units?: string | string[];
  }>;
}

interface CookContentProps {
  slug: string;
  view: RecipeView;
  measurementSystem: MeasurementUnit;
  temperatureUnit: TemperatureUnit;
}

async function CookContent({
  slug,
  view,
  measurementSystem,
  temperatureUnit,
}: CookContentProps) {
  const result = await getRecipeBySlug(slug);
  if (!result.success || !result.data) {
    if (result.error === "Recipe not found") notFound();
    throw new Error(result.error || "Failed to load recipe");
  }

  return (
    <CookMode
      key={result.data.id}
      recipe={result.data}
      swatch={resolveSwatch(result.data.id, result.data.swatch)}
      view={view}
      measurementSystem={view.units ?? measurementSystem}
      temperatureUnit={temperatureUnit}
    />
  );
}

export async function generateMetadata({ params }: CookPageProps) {
  const { slug } = await params;
  const result = await getRecipeBySlug(slug);
  return {
    title: result.data
      ? `Cooking ${result.data.title} | Tastebase`
      : "Cook mode",
  };
}

function single(value: string | string[] | null): string | null {
  return Array.isArray(value) ? null : value;
}

export default async function CookPage({
  params,
  searchParams,
}: CookPageProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/auth/sign-in");
  }

  const { slug } = await params;
  const { servings, units } = await searchParams;
  const view: RecipeView = {
    servings: parseServingsParam(single(servings ?? null)),
    units: parseUnitsParam(single(units ?? null)),
  };

  return (
    <Suspense fallback={<CookModeSkeleton />}>
      <CookContent
        slug={slug}
        view={view}
        measurementSystem={
          session.user.preferredWeightUnit === MeasurementUnit.METRIC
            ? MeasurementUnit.METRIC
            : MeasurementUnit.IMPERIAL
        }
        temperatureUnit={
          session.user.preferredTemperatureUnit === TemperatureUnit.CELSIUS
            ? TemperatureUnit.CELSIUS
            : TemperatureUnit.FAHRENHEIT
        }
      />
    </Suspense>
  );
}
