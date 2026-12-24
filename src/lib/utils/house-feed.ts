import { HouseFeedKind } from "@/lib/types";
import type { HouseFeedItem } from "@/lib/types/house-feed-types";
import type { JournalEntry } from "@/lib/types/journal-types";
import type {
  RecipeCookSummary,
  RecipeNoteWithAuthor,
} from "@/lib/types/recipe-types";
import { timestampToDay } from "@/lib/utils/journal";
import { dayKeyIn } from "@/lib/utils/time-zone";

export const HOUSE_FEED_PARAM = "feed";

// Cook log entries and notes in one list, newest day first. Entries only know
// their day, so on the same day cooks come before notes. While older entries
// are still to load, notes from that far back wait with them, so nothing
// already on screen changes place.
export function buildHouseFeed(
  entries: JournalEntry[],
  notes: RecipeNoteWithAuthor[],
  hasMoreEntries: boolean,
  zone: string,
): HouseFeedItem[] {
  const cooks: HouseFeedItem[] = entries.map((entry) => ({
    kind: HouseFeedKind.ENTRY,
    day: timestampToDay(entry.happenedAt),
    entry,
  }));
  const oldestDay = hasMoreEntries ? (cooks.at(-1)?.day ?? null) : null;
  const written: HouseFeedItem[] = [...notes]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((note) => ({
      kind: HouseFeedKind.NOTE,
      day: dayKeyIn(note.createdAt, zone),
      note,
    }));

  return [
    ...cooks,
    ...written.filter((item) => !oldestDay || item.day > oldestDay),
  ].sort((a, b) => b.day.localeCompare(a.day));
}

export function findPinnedNote(
  notes: RecipeNoteWithAuthor[],
): RecipeNoteWithAuthor | null {
  return notes.find((note) => note.isPinned && !note.isPrivate) ?? null;
}

export function houseCookLine(cooks: RecipeCookSummary): string | null {
  if (cooks.count === 0) return null;
  const times = cooks.count === 1 ? "once" : `${cooks.count} times`;
  return `Cooked ${times} by ${cooks.people === 1 ? "one" : cooks.people} of you`;
}

export function houseFeedPageHref(
  pathname: string,
  query: string,
  page: number,
): string {
  const params = new URLSearchParams(query);
  params.delete("log");
  params.set(HOUSE_FEED_PARAM, String(page));
  return `${pathname}?${params}`;
}

export function withoutLogParam(pathname: string, query: string): string {
  const params = new URLSearchParams(query);
  params.delete("log");
  const rest = params.toString();
  return rest ? `${pathname}?${rest}` : pathname;
}
