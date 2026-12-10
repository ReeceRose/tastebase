import { JournalPhotoWallSkeleton } from "@/components/skeletons/journal-skeletons";
import { TitledPageSkeleton } from "@/components/skeletons/page-skeletons";

export default function JournalPhotosLoading() {
  return (
    <TitledPageSkeleton
      title="Photo wall"
      description={null}
      hasAction={false}
      hasBackLink
    >
      <JournalPhotoWallSkeleton />
    </TitledPageSkeleton>
  );
}
