import { CheckCircle2 } from "lucide-react";
import { PolicyNotice } from "@/components/common/PolicyDialog";
import type { AdminListingAiReview, ListingStatus } from "@/types/listing.type";
import { formatDate } from "@/utils/userUtils";

interface ListingAiReviewNoticeProps {
  aiReview?: AdminListingAiReview | null;
  status?: ListingStatus | null;
  className?: string;
}

/** AI moderation hint for a pending listing; hidden when missing or stale (current=false). */
export default function ListingAiReviewNotice({ aiReview, status, className }: ListingAiReviewNoticeProps) {
  if (status !== "PENDING_REVIEW" || !aiReview?.current) return null;
  const reviewedAt = `Đánh giá lúc ${formatDate(aiReview.reviewedAt)}`;
  const reasons = aiReview.reasons ?? [];

  if (aiReview.verdict === "MANUAL") {
    return (
      <PolicyNotice
        tone="warning"
        title="AI đề nghị admin xem lại"
        summary={`AI đề nghị admin xem lại${reasons.length ? `: ${reasons.join("; ")}` : ""}`}
        subtitle={reviewedAt}
        className={className}
      >
        <ul className="list-disc space-y-1 pl-5">
          {reasons.map((r, i) => <li key={i}>{r}</li>)}
        </ul>
      </PolicyNotice>
    );
  }

  // REJECT lands as REJECTED (status reason shows); unknown verdicts render nothing.
  if (aiReview.verdict !== "APPROVE") return null;

  return (
    <PolicyNotice
      icon={CheckCircle2}
      title="AI không thấy vấn đề"
      summary={`AI không thấy vấn đề · ${reviewedAt}`}
      text={reviewedAt}
      className={className}
    />
  );
}
