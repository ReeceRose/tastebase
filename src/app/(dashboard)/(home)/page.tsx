import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { HomeGreeting } from "@/components/layout/home-greeting";
import {
  DinnerPicksSection,
  ForgottenRecipesSection,
  HouseActivitySection,
  HouseRecipesSection,
  NextMenuSection,
  RecentlyOpenedSection,
} from "@/components/layout/home-sections";
import { OnThisDaySection } from "@/components/layout/journal-lookback-sections";
import {
  DinnerPicksSkeleton,
  HomeActivitySkeleton,
  HomeForgottenSkeleton,
  HomeRecentSkeleton,
  RecipeTileGridSkeleton,
} from "@/components/skeletons/home-skeletons";
import { auth } from "@/lib/auth/auth";
import { parsePicksRound } from "@/lib/utils/dinner-picks";

export const metadata: Metadata = {
  title: "Home | Tastebase",
  description: "What your house is cooking",
};

interface HomePageProps {
  searchParams: Promise<{ picks?: string | string[] }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/auth/sign-in");
  }

  const userId = session.user.id;
  const firstName = session.user.name?.split(" ")[0] || "there";
  const { picks } = await searchParams;
  const picksRound = parsePicksRound(typeof picks === "string" ? picks : null);

  return (
    <div className="space-y-8">
      <HomeGreeting name={firstName} />

      <Suspense fallback={null}>
        <NextMenuSection />
      </Suspense>

      <Suspense fallback={<DinnerPicksSkeleton />}>
        <DinnerPicksSection currentUserId={userId} picksRound={picksRound} />
      </Suspense>

      <Suspense fallback={<HomeActivitySkeleton />}>
        <HouseActivitySection />
      </Suspense>

      <Suspense fallback={<RecipeTileGridSkeleton />}>
        <HouseRecipesSection currentUserId={userId} picksRound={picksRound} />
      </Suspense>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <Suspense fallback={null}>
          <OnThisDaySection />
        </Suspense>
        <Suspense fallback={<HomeRecentSkeleton />}>
          <RecentlyOpenedSection currentUserId={userId} />
        </Suspense>
        <Suspense fallback={<HomeForgottenSkeleton />}>
          <ForgottenRecipesSection currentUserId={userId} />
        </Suspense>
      </div>
    </div>
  );
}
