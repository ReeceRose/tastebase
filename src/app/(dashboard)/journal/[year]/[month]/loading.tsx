import { JournalMonthReviewSkeleton } from "@/components/skeletons/journal-skeletons";
import { TitledPageSkeleton } from "@/components/skeletons/page-skeletons";

export default function JournalMonthLoading() {
  return (
    <TitledPageSkeleton
      title={null}
      description={null}
      hasAction={false}
      hasBackLink
    >
      <JournalMonthReviewSkeleton />
    </TitledPageSkeleton>
  );
}
