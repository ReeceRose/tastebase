import { DinnerReason } from "@/lib/types";
import type {
  DinnerCandidate,
  DinnerChoice,
  DinnerPick,
} from "@/lib/types/home-types";
import {
  OLD_FAVOURITE_GAP_DAYS,
  OLD_FAVOURITE_MIN_COOKS,
} from "@/lib/utils/journal-lookback";
import { daysBetween, shiftDay } from "@/lib/utils/menus";
import { hashString } from "@/lib/utils/swatches";
import { formatTotalTime } from "@/lib/utils/time-formatting";

export const DINNER_PICK_COUNT = 3;
export const QUICK_MINUTES = 30;
export const NOT_LATELY_DAYS = 30;
const NEW_DAYS = 30;
const JUST_MADE_DAYS = 7;
const MAX_ROUND = 10_000;
const TIER_COST = 10;
const EMPTY_COST = 1000;

interface Option extends DinnerChoice {
  tier: number;
}

type ReasonTest = (recipe: DinnerCandidate) => DinnerReason | null;

export function parsePicksRound(value: string | null): number {
  if (!value || !/^\d+$/.test(value)) return 0;
  return Math.min(parseInt(value, 10), MAX_ROUND);
}

export function picksHref(round: number): string {
  return round > 0 ? `/?picks=${round}` : "/";
}

export function picksRoundCount(recipeCount: number): number {
  return Math.max(1, Math.ceil(recipeCount / DINNER_PICK_COUNT));
}

function lastChance(recipe: DinnerCandidate): DinnerReason {
  return recipe.lastMadeDay ? DinnerReason.COLLECTION : DinnerReason.UNTRIED;
}

// The three slots, each with its reasons from best to worst. Any recipe can
// fill any slot in the end, with a reason that's still true of it.
function slotTests(today: string): ReasonTest[][] {
  const notSince = (recipe: DinnerCandidate, days: number) =>
    recipe.lastMadeDay !== null && recipe.lastMadeDay <= shiftDay(today, -days);
  const newSince = shiftDay(today, -NEW_DAYS);
  return [
    [
      (recipe) =>
        recipe.totalMinutes !== null && recipe.totalMinutes <= QUICK_MINUTES
          ? DinnerReason.QUICK
          : null,
      lastChance,
    ],
    [
      (recipe) =>
        recipe.timesMadeByViewer >= OLD_FAVOURITE_MIN_COOKS &&
        notSince(recipe, OLD_FAVOURITE_GAP_DAYS)
          ? DinnerReason.OLD_FAVOURITE
          : null,
      (recipe) =>
        notSince(recipe, NOT_LATELY_DAYS) ? DinnerReason.NOT_LATELY : null,
      (recipe) =>
        recipe.isFavourite && !recipe.lastMadeDay
          ? DinnerReason.FAVOURITE
          : null,
      lastChance,
    ],
    [
      (recipe) =>
        !recipe.isOwn && recipe.addedDay >= newSince
          ? DinnerReason.NEW_FROM_HOUSE
          : null,
      (recipe) =>
        !recipe.isOwn && !recipe.lastMadeDay ? DinnerReason.UNTRIED : null,
      lastChance,
    ],
  ];
}

// Best reason first, then anything not made this past week, then an order
// that's shuffled once a day.
function buildQueue(
  candidates: DinnerCandidate[],
  tests: ReasonTest[],
  today: string,
  seed: string,
): Option[] {
  const recent = shiftDay(today, -JUST_MADE_DAYS);
  return candidates
    .flatMap((recipe) => {
      const reasons = tests.map((test) => test(recipe));
      const tier = reasons.findIndex((reason) => reason !== null);
      const reason = reasons[tier];
      if (!reason) return [];
      const justMade =
        recipe.lastMadeDay !== null && recipe.lastMadeDay > recent;
      return [
        {
          id: recipe.id,
          reason,
          tier,
          justMade: justMade ? 1 : 0,
          order: hashString(`${seed}:${recipe.id}`),
        },
      ];
    })
    .sort(
      (a, b) =>
        a.tier - b.tier ||
        a.justMade - b.justMade ||
        a.order - b.order ||
        a.id.localeCompare(b.id),
    );
}

// Fills the empty slots so none takes a recipe another slot needed more. The
// first few options are enough, since only the other slots can take one.
function fillSlots(
  slots: (Option | null)[],
  queues: Option[][],
  avoid: Set<string>,
): (Option | null)[] {
  const options = queues.map((queue) => {
    const free: Option[] = [];
    for (const option of queue) {
      if (avoid.has(option.id)) continue;
      free.push(option);
      if (free.length === DINNER_PICK_COUNT) break;
    }
    return free;
  });
  let best = slots;
  let bestCost = Number.POSITIVE_INFINITY;

  const visit = (index: number, chosen: (Option | null)[], cost: number) => {
    if (cost >= bestCost) return;
    if (index === slots.length) {
      best = chosen;
      bestCost = cost;
      return;
    }
    const filled = slots[index];
    if (filled) {
      visit(index + 1, [...chosen, filled], cost);
      return;
    }
    options[index].forEach((option, position) => {
      if (chosen.some((other) => other?.id === option.id)) return;
      visit(
        index + 1,
        [...chosen, option],
        cost + option.tier * TIER_COST + position,
      );
    });
    visit(index + 1, [...chosen, null], cost + EMPTY_COST);
  };
  visit(0, [], 0);
  return best;
}

// Three different recipes for a round. Rounds work through the collection, and
// only the last one repeats earlier picks, to make up its three.
export function chooseDinnerPicks(
  candidates: DinnerCandidate[],
  today: string,
  seed: string,
  round: number,
): DinnerChoice[] {
  const queues = slotTests(today).map((tests) =>
    buildQueue(candidates, tests, today, seed),
  );
  const target = round % picksRoundCount(candidates.length);
  const used = new Set<string>();
  let slots: (Option | null)[] = [];
  for (let current = 0; current <= target; current++) {
    slots = fillSlots([null, null, null], queues, used);
    for (const option of slots) if (option) used.add(option.id);
  }
  if (slots.includes(null)) {
    const showing = new Set(slots.flatMap((slot) => (slot ? [slot.id] : [])));
    slots = fillSlots(slots, queues, showing);
  }
  return slots.flatMap((slot) =>
    slot ? [{ id: slot.id, reason: slot.reason }] : [],
  );
}

export function dinnerPickLabel(pick: DinnerPick): string {
  const labels: Record<DinnerReason, string> = {
    [DinnerReason.QUICK]: "Quick",
    [DinnerReason.OLD_FAVOURITE]: "You used to make this",
    [DinnerReason.NOT_LATELY]: "Not made in a while",
    [DinnerReason.FAVOURITE]: "One of your favourites",
    [DinnerReason.NEW_FROM_HOUSE]: `New from ${pick.recipe.author.name}`,
    [DinnerReason.UNTRIED]: "Give this a try",
    [DinnerReason.COLLECTION]: "From your collection",
  };
  return labels[pick.reason];
}

function lastMadeText(day: string, today: string): string {
  const month = new Date(`${day}T12:00:00Z`).toLocaleDateString("en-CA", {
    timeZone: "UTC",
    month: "long",
    year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  });
  return `last made in ${month}`;
}

function addedText(day: string, today: string): string {
  const days = daysBetween(day, today);
  if (days <= 0) return "added today";
  return days === 1 ? "added yesterday" : `added ${days} days ago`;
}

export function dinnerPickDetails(
  pick: DinnerPick,
  currentUserId: string,
  today: string,
): string {
  const { recipe, reason } = pick;
  const own = recipe.author.id === currentUserId;
  const showsLastMade =
    reason === DinnerReason.OLD_FAVOURITE || reason === DinnerReason.NOT_LATELY;
  let note = own ? "Your recipe" : `${recipe.author.name}'s recipe`;
  if (pick.madeToday) note = "made today";
  else if (reason === DinnerReason.NEW_FROM_HOUSE) {
    note = addedText(pick.addedDay, today);
  } else if (showsLastMade && pick.lastMadeDay) {
    note = lastMadeText(pick.lastMadeDay, today);
  }
  return [formatTotalTime(recipe.totalMinutes), note]
    .filter(Boolean)
    .join(" · ");
}
