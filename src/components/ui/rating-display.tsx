"use client";

import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { Star } from "lucide-react";
import { ComponentSize } from "@/lib/types";
import { cn } from "@/lib/utils";

interface InteractiveRatingProps {
  rating?: number;
  maxRating?: number;
  size?: ComponentSize;
  label?: string;
  onRatingChange: (rating: number | undefined) => void;
  onHover?: (rating: number | undefined) => void;
  clearable?: boolean;
  className?: string;
}

const STAR_SIZES: Record<ComponentSize, string> = {
  [ComponentSize.SM]: "h-4 w-4",
  [ComponentSize.MD]: "h-6 w-6",
  [ComponentSize.LG]: "h-8 w-8",
};

export function InteractiveRating({
  rating,
  maxRating = 5,
  size = ComponentSize.MD,
  label = "Rating",
  onRatingChange,
  onHover,
  clearable = true,
  className,
}: InteractiveRatingProps) {
  return (
    <div className={cn("flex items-center gap-1", className)}>
      <RadioGroupPrimitive.Root
        aria-label={label}
        orientation="horizontal"
        value={rating === undefined ? "" : String(rating)}
        onValueChange={(value) => onRatingChange(parseInt(value, 10))}
        className="flex items-center gap-1"
      >
        {Array.from({ length: maxRating }, (_, index) => {
          const starValue = index + 1;
          const isFilled = rating !== undefined && starValue <= rating;

          return (
            <RadioGroupPrimitive.Item
              key={starValue}
              value={String(starValue)}
              aria-label={`${starValue} ${starValue === 1 ? "star" : "stars"}`}
              className="rounded-sm p-1 outline-none transition-colors hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring"
              onClick={(event) => {
                if (!clearable || rating !== starValue) return;
                event.preventDefault();
                onRatingChange(undefined);
              }}
              onMouseEnter={() => onHover?.(starValue)}
              onMouseLeave={() => onHover?.(undefined)}
            >
              <Star
                aria-hidden
                className={cn(
                  STAR_SIZES[size],
                  "transition-all duration-200",
                  isFilled
                    ? "fill-primary text-primary"
                    : "text-muted-foreground hover:text-primary",
                )}
              />
            </RadioGroupPrimitive.Item>
          );
        })}
      </RadioGroupPrimitive.Root>
      {clearable && rating !== undefined && (
        <button
          type="button"
          aria-label="Clear rating"
          className="ml-2 rounded-sm text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
          onClick={() => onRatingChange(undefined)}
        >
          Clear
        </button>
      )}
    </div>
  );
}
