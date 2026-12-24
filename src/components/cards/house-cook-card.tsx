import { Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";
import { CircleMotif } from "@/components/ui/circle-motif";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { AvatarSize, RecipeImageSize } from "@/lib/types";
import type { HouseCook } from "@/lib/types/home-types";
import { cn } from "@/lib/utils";
import { formatActivityDay } from "@/lib/utils/activity-day";
import { recipeImageUrl } from "@/lib/utils/recipe-image-url";
import { swatchClasses } from "@/lib/utils/swatches";

interface HouseCookCardProps {
  cook: HouseCook;
  today: string;
}

function separator(index: number, count: number): string {
  if (index === 0) return "";
  return index === count - 1 ? " and " : ", ";
}

export function HouseCookCard({ cook, today }: HouseCookCardProps) {
  const plate = swatchClasses(cook.recipes[0].swatch);

  return (
    <article className="relative grid h-full grid-cols-[112px_1fr] overflow-hidden rounded-tile bg-card sm:grid-cols-[144px_1fr]">
      <div
        aria-hidden
        className={cn(
          "relative min-h-32 overflow-hidden sm:min-h-36",
          plate.bg,
        )}
      >
        {cook.photo ? (
          <Image
            src={recipeImageUrl(cook.photo, RecipeImageSize.MEDIUM)}
            alt=""
            fill
            className="object-cover"
            sizes="144px"
            unoptimized
          />
        ) : (
          <CircleMotif
            className={cn(
              "top-1/2 left-1/2 size-20 -translate-x-1/2 -translate-y-1/2",
              plate.deep,
            )}
          />
        )}
      </div>
      <div className="min-w-0 space-y-1.5 p-4 sm:p-5">
        <p className="flex items-center gap-2 text-meta">
          <MemberAvatar
            userId={cook.actor.id}
            name={cook.actor.name}
            size={AvatarSize.SM}
            decorative
          />
          <span className="min-w-0">
            <span className="font-extrabold">{cook.actor.name}</span>{" "}
            <span className="font-normal text-muted-foreground">
              made it ·{" "}
              <span className="whitespace-nowrap">
                {formatActivityDay(cook.day, today)}
              </span>
            </span>
          </span>
        </p>
        <h3 className="wrap-break-word text-tile">
          {cook.recipes.map((recipe, index) => (
            <Fragment key={recipe.slug}>
              {separator(index, cook.recipes.length)}
              <Link
                href={`/recipes/${recipe.slug}`}
                className={cn(
                  "rounded-sm underline decoration-2 decoration-transparent underline-offset-4 outline-none hover:decoration-accent focus-visible:ring-[3px] focus-visible:ring-ring",
                  index === 0
                    ? "after:absolute after:inset-0"
                    : "relative z-10",
                )}
              >
                {recipe.title}
              </Link>
            </Fragment>
          ))}
        </h3>
        {cook.rating && (
          <p className="flex items-center gap-0.5">
            <span className="sr-only">Rated {cook.rating} out of 5</span>
            {[1, 2, 3, 4, 5].map((value) => (
              <Star
                key={`house-cook-star-${value}`}
                aria-hidden
                className={cn(
                  "size-4",
                  value <= (cook.rating ?? 0)
                    ? "fill-accent text-accent"
                    : "text-muted-foreground/40",
                )}
              />
            ))}
          </p>
        )}
        {cook.words && (
          <p className="line-clamp-3 wrap-break-word text-body">{cook.words}</p>
        )}
      </div>
    </article>
  );
}
