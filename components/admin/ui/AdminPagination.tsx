import { cn } from '@/lib/utils/cn';

export interface AdminPaginationProps {
  page: number;
  limit: number;
  total: number;
  /** Rows shown on this page (defaults to what page/limit/total imply). */
  shown?: number;
  onPageChange: (page: number) => void;
  /** e.g. "haber", "üye": used in the summary text. */
  noun?: string;
  disabled?: boolean;
  className?: string;
}

const BUTTON_CLASS =
  'min-h-[44px] rounded-btn border border-line bg-white px-4 text-sm font-semibold text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50';

/** "41-60 / 312 kayıt" plus previous/next buttons. Hidden when there is nothing to page. */
export function AdminPagination({
  page,
  limit,
  total,
  shown,
  onPageChange,
  noun = 'kayıt',
  disabled,
  className,
}: AdminPaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / Math.max(limit, 1)));
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = total === 0 ? 0 : Math.min(total, from - 1 + (shown ?? limit));

  return (
    <nav
      aria-label="Sayfalama"
      className={cn('flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4', className)}
    >
      <p className="text-sm text-muted" aria-live="polite">
        {total === 0 ? `0 ${noun}` : `${from}-${to} / ${total.toLocaleString('tr-TR')} ${noun}`}
      </p>
      {pageCount > 1 ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            className={BUTTON_CLASS}
            disabled={disabled || page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Önceki
          </button>
          <span className="px-2 text-sm text-muted">
            Sayfa {page} / {pageCount}
          </span>
          <button
            type="button"
            className={BUTTON_CLASS}
            disabled={disabled || page >= pageCount}
            onClick={() => onPageChange(page + 1)}
          >
            Sonraki
          </button>
        </div>
      ) : null}
    </nav>
  );
}
