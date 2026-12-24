import type { ActivityKind, DinnerReason, RecipeSwatch } from "@/lib/types";
import type { RecipeAuthor, RecipeSummary } from "@/lib/types/recipe-types";

// What picking needs to know about a recipe. Days are YYYY-MM-DD for the
// viewer, and cooks from today aren't counted, so picks hold all day.
export interface DinnerCandidate {
  id: string;
  isOwn: boolean;
  isFavourite: boolean;
  totalMinutes: number | null;
  addedDay: string;
  timesMadeByViewer: number;
  lastMadeDay: string | null;
}

export interface DinnerChoice {
  id: string;
  reason: DinnerReason;
}

export interface DinnerPick {
  recipe: RecipeSummary;
  reason: DinnerReason;
  addedDay: string;
  lastMadeDay: string | null;
  madeToday: boolean;
}

export interface DinnerPicksResult {
  picks: DinnerPick[];
  today: string;
  // null when every recipe is already showing
  nextRound: number | null;
  recipeCount: number;
  error: string | null;
}

export interface HomeMenuTask {
  id: string;
  label: string;
  time: string | null;
}

export interface HomeMenu {
  id: string;
  slug: string;
  title: string;
  swatch: RecipeSwatch;
  eventDate: string;
  today: string;
  isOwner: boolean;
  ownerName: string;
  tasks: HomeMenuTask[];
}

export interface ActivityRecipe {
  slug: string;
  title: string;
  swatch: RecipeSwatch;
}

// Something someone else made: a shared journal entry, or a plain cook
export interface HouseCook {
  id: string;
  actor: RecipeAuthor;
  recipes: ActivityRecipe[];
  day: string;
  at: Date;
  rating: number | null;
  words: string | null;
  photo: string | null;
}

export interface HouseActivityItem {
  id: string;
  kind: ActivityKind;
  actor: RecipeAuthor;
  recipe: ActivityRecipe;
  day: string;
  at: Date;
  excerpt: string | null;
}

export interface HouseEdits {
  actor: RecipeAuthor;
  recipeCount: number;
}

export interface HouseActivityResult {
  today: string;
  cooks: HouseCook[];
  lines: HouseActivityItem[];
  edits: HouseEdits[];
  livesAlone: boolean;
  error: string | null;
}
