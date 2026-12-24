"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { LinkRecipeResultsSkeleton } from "@/components/skeletons/link-recipe-results-skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { useDebouncedValue } from "@/hooks/use-debounced-search";
import { searchLinkableRecipes } from "@/lib/server-actions/linked-recipe-actions";
import { AvatarSize, RecipeImageSize } from "@/lib/types";
import type { LinkedRecipe, RecipeSummary } from "@/lib/types/recipe-types";
import { cn } from "@/lib/utils";
import { recipeImageUrl } from "@/lib/utils/recipe-image-url";
import { swatchClasses } from "@/lib/utils/swatches";
import { formatTotalTime } from "@/lib/utils/time-formatting";

const SEARCH_DELAY_MS = 200;

interface LinkRecipeSearchProps {
  initialQuery: string;
  excludeRecipeId: string | null;
  onSelect: (recipe: LinkedRecipe) => void;
}

export function LinkRecipeSearch({
  initialQuery,
  excludeRecipeId,
  onSelect,
}: LinkRecipeSearchProps) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<RecipeSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const search = useDebouncedValue(query, SEARCH_DELAY_MS);

  useEffect(() => {
    let current = true;
    searchLinkableRecipes(search, excludeRecipeId)
      .catch(() => ({ success: false, recipes: [] }))
      .then((result) => {
        if (!current) return;
        setResults(result.recipes);
        setFailed(!result.success);
      });
    return () => {
      current = false;
    };
  }, [search, excludeRecipeId]);

  return (
    <div className="min-w-0 space-y-3">
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onFocus={(event) => event.target.select()}
        aria-label="Search recipes"
        placeholder="Search recipes"
        className="h-11"
      />
      {results === null && <LinkRecipeResultsSkeleton />}
      {failed && (
        <p role="alert" className="text-meta text-destructive">
          The search didn't work. Try again.
        </p>
      )}
      {results !== null && !failed && results.length === 0 && (
        <p className="text-meta text-muted-foreground">
          No recipes match that.
        </p>
      )}
      {results !== null && results.length > 0 && (
        <ul className="min-w-0 space-y-1">
          {results.map((recipe) => (
            <li key={recipe.id}>
              <button
                type="button"
                onClick={() => onSelect(recipe)}
                className="flex w-full items-center gap-3 rounded-control p-2 text-left outline-none hover:bg-foreground/5 focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    "relative size-12 shrink-0 overflow-hidden rounded-control",
                    swatchClasses(recipe.swatch).bg,
                  )}
                >
                  {recipe.heroImage && (
                    <Image
                      src={recipeImageUrl(
                        recipe.heroImage.filename,
                        RecipeImageSize.THUMBNAIL,
                      )}
                      alt=""
                      fill
                      sizes="48px"
                      className="object-cover"
                      unoptimized
                    />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-extrabold">
                    {recipe.title}
                  </span>
                  <span className="block truncate text-meta text-muted-foreground">
                    {[
                      recipe.source,
                      recipe.cuisine,
                      formatTotalTime(recipe.totalMinutes),
                      recipe.isPublic ? null : "Only you",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {recipe.description && (
                    <span className="block truncate text-meta text-muted-foreground">
                      {recipe.description}
                    </span>
                  )}
                </span>
                <MemberAvatar
                  userId={recipe.author.id}
                  name={recipe.author.name}
                  size={AvatarSize.SM}
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface LinkRecipeDialogProps extends LinkRecipeSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LinkRecipeDialog({
  open,
  onOpenChange,
  initialQuery,
  excludeRecipeId,
  onSelect,
}: LinkRecipeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Link a recipe</DialogTitle>
          <DialogDescription>
            The ingredient will open the recipe you pick.
          </DialogDescription>
        </DialogHeader>
        <LinkRecipeSearch
          initialQuery={initialQuery}
          excludeRecipeId={excludeRecipeId}
          onSelect={onSelect}
        />
      </DialogContent>
    </Dialog>
  );
}
