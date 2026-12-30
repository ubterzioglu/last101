import type { DataReview } from '@/lib/data-review';
import { formatReviewMonth } from '@/lib/data-review';
import { cn } from '@/lib/utils/cn';

interface ToolDataReviewProps {
  review: DataReview;
  /** Optional lead text before "Son kontrol", e.g. the dataset year. */
  lead?: string;
  className?: string;
}

/**
 * Small muted line under time-sensitive tool data: the provisional note (if any),
 * "Son kontrol: <ay yıl>" and the official source links.
 */
export function ToolDataReview({ review, lead, className }: ToolDataReviewProps) {
  return (
    <div className={cn('space-y-2 text-sm leading-relaxed text-muted', className)} data-pw="tool-data-review">
      {review.provisional && review.provisionalNote && (
        <p role="note" className="border-l-2 border-alm-orange pl-3 text-ink">
          {review.provisionalNote}
        </p>
      )}
      <p>
        {lead && <span>{lead} · </span>}
        <span>
          Son kontrol: <time dateTime={review.reviewedAt}>{formatReviewMonth(review.reviewedAt)}</time>
        </span>
        {review.sources.length > 0 && (
          <>
            {' · '}Kaynaklar:{' '}
            {review.sources.map((source, index) => (
              <span key={source.url}>
                {index > 0 && ', '}
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-700 underline underline-offset-4 transition-colors hover:text-ink"
                >
                  {source.label}
                </a>
              </span>
            ))}
          </>
        )}
      </p>
    </div>
  );
}
