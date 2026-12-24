import type { HouseFeedKind } from "@/lib/types";
import type { JournalEntry } from "@/lib/types/journal-types";
import type { RecipeNoteWithAuthor } from "@/lib/types/recipe-types";

export interface HouseFeedEntry {
  kind: HouseFeedKind.ENTRY;
  day: string;
  entry: JournalEntry;
}

export interface HouseFeedNote {
  kind: HouseFeedKind.NOTE;
  day: string;
  note: RecipeNoteWithAuthor;
}

export type HouseFeedItem = HouseFeedEntry | HouseFeedNote;

export interface HouseFeed {
  items: HouseFeedItem[];
  page: number;
  hasMore: boolean;
  error: string | null;
}
