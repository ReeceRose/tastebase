import Image from "next/image";
import Link from "next/link";
import { CircleMotif, TILE_MOTIF_MOTION } from "@/components/ui/circle-motif";
import { RecipeImageSize } from "@/lib/types";
import type { DinnerPick } from "@/lib/types/home-types";
import { cn } from "@/lib/utils";
import { dinnerPickDetails, dinnerPickLabel } from "@/lib/utils/dinner-picks";
import { recipeImageUrl } from "@/lib/utils/recipe-image-url";
import { swatchClasses } from "@/lib/utils/swatches";

interface DinnerPickCardProps {
  pick: DinnerPick;
  currentUserId: string;
  today: string;
}

export function DinnerPickCard({
  pick,
  currentUserId,
  today,
}: DinnerPickCardProps) {
  const { recipe } = pick;
  const classes = swatchClasses(recipe.swatch);

  return (
    <Link
      href={`/recipes/${recipe.slug}`}
      className={cn(
        "group relative flex h-full min-h-[132px] flex-col justify-center overflow-hidden rounded-tile p-5 pr-32 outline-none transition-[filter] duration-150 hover:brightness-95 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:min-h-[320px] md:justify-start md:p-6 md:pb-44",
        classes.bg,
        classes.fg,
      )}
    >
      {recipe.heroImage ? (
        <span
          aria-hidden
          className="absolute top-1/2 -right-7 size-34 -translate-y-1/2 overflow-hidden rounded-full ring-4 ring-white/25 md:top-auto md:-right-8 md:-bottom-10 md:size-48 md:translate-y-0"
        >
          <Image
            src={recipeImageUrl(
              recipe.heroImage.filename,
              RecipeImageSize.MEDIUM,
            )}
            alt=""
            fill
            priority
            className="object-cover transition-[scale] duration-500 ease-out motion-safe:group-hover:scale-105 motion-safe:group-focus-visible:scale-105"
            sizes="(max-width: 768px) 136px, 192px"
            unoptimized
          />
        </span>
      ) : (
        <CircleMotif
          className={cn(
            "-right-9 -bottom-12 size-34 motion-safe:group-hover:scale-110 motion-safe:group-focus-visible:scale-110 md:size-48",
            TILE_MOTIF_MOTION,
            classes.deep,
          )}
        />
      )}
      <span className="relative text-meta">{dinnerPickLabel(pick)}</span>
      <h3 className="relative mt-1.5 line-clamp-3 wrap-break-word text-tile md:text-heading">
        {recipe.title}
      </h3>
      <span className="relative mt-2 text-meta">
        {dinnerPickDetails(pick, currentUserId, today)}
      </span>
    </Link>
  );
}
