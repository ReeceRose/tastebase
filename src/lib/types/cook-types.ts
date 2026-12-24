import type { MeasurementUnit } from "@/lib/types";
import type { JournalPhotoUpload } from "@/lib/types/journal-types";
import type { StepTimer } from "@/lib/types/recipe-types";

// What the reader changed from the recipe's own servings and their usual
// units. null means unchanged.
export interface RecipeView {
  servings: number | null;
  units: MeasurementUnit | null;
}

export type RecipeViewChange = Partial<RecipeView>;

export interface CookSession {
  step: number;
  timers: StepTimer[];
  savedAt: number;
}

// A cook that's recorded, and what the person has said about it so far.
// entryId is the journal entry's id if they save, so a retry can't add two.
export interface CookFinish {
  entryId: string;
  cookedOn: string;
  timesCooked: number;
  rating: number | null;
  content: string;
  photos: JournalPhotoUpload[];
  onlyMe: boolean;
  savedAt: number;
}

export type CookFinishChange = Partial<CookFinish>;

export interface TouchPoint {
  x: number;
  y: number;
}
