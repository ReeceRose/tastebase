import Link from "next/link";
import { HouseCookCard } from "@/components/cards/house-cook-card";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { ActivityKind } from "@/lib/types";
import type { HouseActivityResult } from "@/lib/types/home-types";
import { formatActivityDay } from "@/lib/utils/activity-day";

interface HouseActivityProps {
  activity: HouseActivityResult;
}

const ACTION_LABELS: Record<ActivityKind, string> = {
  [ActivityKind.ADDED]: "added",
  [ActivityKind.NOTE]: "left a note on",
};

export function HouseActivity({ activity }: HouseActivityProps) {
  const { cooks, lines, edits, today } = activity;
  const hasLines = lines.length > 0 || edits.length > 0;

  if (cooks.length === 0 && !hasLines) {
    return (
      <p className="max-w-[60ch] text-muted-foreground">
        When others in your house cook something, add recipes or leave notes,
        you'll see it here.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {cooks.length > 0 && (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {cooks.map((cook) => (
            <li key={cook.id}>
              <HouseCookCard cook={cook} today={today} />
            </li>
          ))}
        </ul>
      )}
      {hasLines && (
        <ul className="divide-y-2 divide-background rounded-tile bg-card px-5 py-2">
          {lines.map((item) => (
            <li
              key={item.id}
              className="grid grid-cols-[30px_1fr_auto] items-start gap-3 py-3"
            >
              <MemberAvatar
                userId={item.actor.id}
                name={item.actor.name}
                decorative
              />
              <p className="min-w-0 wrap-break-word">
                <span className="font-extrabold">{item.actor.name}</span>{" "}
                {ACTION_LABELS[item.kind]}{" "}
                <Link
                  href={`/recipes/${item.recipe.slug}`}
                  className="font-extrabold underline decoration-2 decoration-transparent underline-offset-4 outline-none hover:decoration-accent focus-visible:decoration-accent"
                >
                  {item.recipe.title}
                </Link>
                {item.excerpt && (
                  <span className="mt-1 block text-muted-foreground">
                    “{item.excerpt}”
                  </span>
                )}
              </p>
              <span className="text-meta font-normal text-muted-foreground">
                {formatActivityDay(item.day, today)}
              </span>
            </li>
          ))}
          {edits.map((edit) => (
            <li
              key={`edits-${edit.actor.id}`}
              className="py-2.5 text-meta font-normal text-muted-foreground"
            >
              {edit.actor.name} updated {edit.recipeCount}{" "}
              {edit.recipeCount === 1 ? "recipe" : "recipes"}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
