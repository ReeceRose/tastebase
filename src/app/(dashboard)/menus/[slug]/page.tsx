import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MenuPage } from "@/components/layout/menu-page";
import { MenuPageSkeleton } from "@/components/skeletons/menu-skeletons";
import { auth } from "@/lib/auth/auth";
import { getMenu } from "@/lib/server-actions/menu-actions";
import { measurementSystemFor } from "@/lib/utils/user-preferences";

interface MenuRouteProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: MenuRouteProps) {
  const { slug } = await params;
  const menu = await getMenu(slug).catch(() => null);
  return { title: menu ? `${menu.title} | Tastebase` : "Menu not found" };
}

export default async function MenuRoute({ params }: MenuRouteProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/auth/sign-in");
  }

  const { slug } = await params;

  return (
    <Suspense fallback={<MenuPageSkeleton />}>
      <MenuPage
        slug={slug}
        system={measurementSystemFor(session.user.preferredWeightUnit ?? null)}
      />
    </Suspense>
  );
}
