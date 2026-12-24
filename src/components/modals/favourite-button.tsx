"use client";

import { Heart } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useNavCounts } from "@/components/navigation/nav-counts-provider";
import { Button } from "@/components/ui/button";
import { useShortcutAction } from "@/hooks/use-shortcut-action";
import { setFavourite } from "@/lib/server-actions/recipe-favorites-actions";
import {
  ButtonVariant,
  KeyboardShortcutAction,
  NavCountKey,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface FavouriteButtonProps {
  recipeId: string;
  initialIsFavourite: boolean;
}

export function FavouriteButton({
  recipeId,
  initialIsFavourite,
}: FavouriteButtonProps) {
  const { adjustCount } = useNavCounts();
  const [isFavourite, setIsFavourite] = useState(initialIsFavourite);
  const saved = useRef(initialIsFavourite);
  const latestRequest = useRef(0);

  const show = (value: boolean) => {
    setIsFavourite(value);
    adjustCount(NavCountKey.FAVOURITES, value ? 1 : -1);
  };

  const toggle = async () => {
    const next = !isFavourite;
    latestRequest.current += 1;
    const request = latestRequest.current;
    show(next);
    const result = await setFavourite(recipeId, next).catch(() => null);
    if (result?.success) saved.current = next;
    if (request !== latestRequest.current || saved.current === next) return;
    show(saved.current);
    toast.error("Couldn't update your favourites. Try again.");
  };

  useShortcutAction(KeyboardShortcutAction.FAVOURITE_RECIPE, toggle);

  return (
    <Button
      variant={ButtonVariant.SECONDARY}
      size="lg"
      aria-label="Favourite"
      aria-pressed={isFavourite}
      onClick={toggle}
      className="group w-13 px-0 has-[>svg]:px-0"
    >
      <Heart
        className={cn(
          "size-5 transition-transform duration-150 ease-out motion-safe:group-active:scale-115",
          isFavourite && "fill-swatch-tomato text-swatch-tomato",
        )}
      />
    </Button>
  );
}
