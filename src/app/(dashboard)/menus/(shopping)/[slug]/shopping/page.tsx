import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ShoppingLoadFailed } from "@/components/cards/shopping-load-failed";
import { MenuShoppingView } from "@/components/layout/menu-shopping-view";
import { ShoppingViewSkeleton } from "@/components/skeletons/shopping-view-skeleton";
import { auth } from "@/lib/auth/auth";
import { getMenuShopping } from "@/lib/server-actions/menu-shopping-actions";
import type { MeasurementUnit } from "@/lib/types";
import { measurementSystemFor } from "@/lib/utils/user-preferences";

interface MenuShoppingRouteProps {
  params: Promise<{ slug: string }>;
}

interface MenuShoppingContentProps {
  slug: string;
  system: MeasurementUnit;
}

async function MenuShoppingContent({ slug, system }: MenuShoppingContentProps) {
  const result = await getMenuShopping(slug);
  if (!result.success) {
    return (
      <ShoppingLoadFailed
        backHref={`/menus/${slug}`}
        backLabel="Back to menu"
      />
    );
  }
  if (!result.data) notFound();

  return (
    <MenuShoppingView
      key={result.data.menu.id}
      shopping={result.data}
      system={system}
    />
  );
}

export async function generateMetadata({ params }: MenuShoppingRouteProps) {
  const { slug } = await params;
  const result = await getMenuShopping(slug);
  return {
    title:
      result.success && result.data
        ? `Shopping for ${result.data.menu.title} | Tastebase`
        : "Shopping list | Tastebase",
  };
}

export default async function MenuShoppingRoute({
  params,
}: MenuShoppingRouteProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/auth/sign-in");
  }

  const { slug } = await params;

  return (
    <Suspense fallback={<ShoppingViewSkeleton />}>
      <MenuShoppingContent
        slug={slug}
        system={measurementSystemFor(session.user.preferredWeightUnit ?? null)}
      />
    </Suspense>
  );
}
