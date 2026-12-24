import Link from "next/link";
import { JournalPhotoGrid } from "@/components/lists/journal-photo-grid";
import { ShowMoreLink } from "@/components/navigation/show-more-link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadError } from "@/components/ui/load-error";
import { getJournalPhotos } from "@/lib/server-actions/journal-lookback-actions";
import { ButtonVariant } from "@/lib/types";
import { groupPhotosByMonth } from "@/lib/utils/journal-lookback";

interface JournalPhotoWallProps {
  page: number;
}

export async function JournalPhotoWall({ page }: JournalPhotoWallProps) {
  const { photos, hasMore, error } = await getJournalPhotos(page);

  if (error) return <LoadError message={error} />;

  if (photos.length === 0) {
    return (
      <EmptyState
        title="No photos yet"
        description="Add photos to your journal entries and they'll all collect here."
        action={
          <Button variant={ButtonVariant.ACCENT} asChild>
            <Link href="/journal">Go to your journal</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <JournalPhotoGrid months={groupPhotosByMonth(photos)} />
      {hasMore && (
        <ShowMoreLink
          href={`/journal/photos?page=${page + 1}`}
          label="Show older photos"
        />
      )}
    </div>
  );
}
