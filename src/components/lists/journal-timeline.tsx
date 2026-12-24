import { JournalEntryFeed } from "@/components/lists/journal-entry-feed";
import { NewJournalEntryButton } from "@/components/modals/new-journal-entry-button";
import { ShowMoreLink } from "@/components/navigation/show-more-link";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadError } from "@/components/ui/load-error";
import { getJournal } from "@/lib/server-actions/journal-actions";
import { ButtonVariant, ComponentSize, JournalFilter } from "@/lib/types";
import { groupJournalByMonth, journalPageHref } from "@/lib/utils/journal";

interface JournalTimelineProps {
  filter: JournalFilter;
  page: number;
  currentUserId: string;
}

const EMPTY_COPY: Record<JournalFilter, string> = {
  [JournalFilter.ALL]:
    "Log what you cook, with photos and how it went, or keep notes. They all land here, newest first.",
  [JournalFilter.COOKED]:
    "Nothing logged yet. After you make something, add it here with a photo.",
  [JournalFilter.NOTES]: "No notes yet. Use them for anything worth keeping.",
  [JournalFilter.EVERYONE]:
    "When anyone in the house logs a cook or a note and leaves it shared, it lands here.",
};

export async function JournalTimeline({
  filter,
  page,
  currentUserId,
}: JournalTimelineProps) {
  const everyone = filter === JournalFilter.EVERYONE;
  const journal = await getJournal(filter, page);

  if (!journal.success) {
    return <LoadError message={journal.error ?? "Your journal didn't load."} />;
  }

  return (
    <div className="space-y-8">
      {journal.entries.length === 0 ? (
        <EmptyState
          title={everyone ? "Nothing shared yet" : "Your journal is empty"}
          description={EMPTY_COPY[filter]}
          action={
            <NewJournalEntryButton
              label={everyone ? "Add an entry" : "Add your first entry"}
              presetRecipe={null}
              variant={ButtonVariant.ACCENT}
              size={ComponentSize.MD}
              initiallyOpen={false}
            />
          }
        />
      ) : (
        <JournalEntryFeed
          groups={groupJournalByMonth(journal.entries)}
          currentUserId={currentUserId}
          showAuthor={everyone}
          showRecipe
          timeline
        />
      )}
      {journal.hasMore && (
        <ShowMoreLink
          href={journalPageHref(filter, page + 1)}
          label="Show older entries"
        />
      )}
    </div>
  );
}
