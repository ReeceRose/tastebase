import { JournalYearReviewSkeleton } from "@/components/skeletons/journal-skeletons";
import { TitledPageSkeleton } from "@/components/skeletons/page-skeletons";

export default function JournalYearLoading() {
  return (
    <TitledPageSkeleton
      title={null}
      description={null}
      hasAction={false}
      hasBackLink
    >
      <JournalYearReviewSkeleton />
    </TitledPageSkeleton>
  );
}
