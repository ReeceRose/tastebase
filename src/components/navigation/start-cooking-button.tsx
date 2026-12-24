"use client";

import { ChefHat } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cookModeHref, parseRecipeView } from "@/lib/utils/recipe-view";

interface StartCookingButtonProps {
  slug: string;
  compact?: boolean;
}

export function StartCookingButton({
  slug,
  compact = false,
}: StartCookingButtonProps) {
  const view = parseRecipeView(useSearchParams().toString());

  return (
    <Button size={compact ? "default" : "lg"} asChild>
      <Link href={cookModeHref(slug, view)}>
        <ChefHat className="size-5" />
        {compact ? "Cook" : "Start cooking"}
      </Link>
    </Button>
  );
}
