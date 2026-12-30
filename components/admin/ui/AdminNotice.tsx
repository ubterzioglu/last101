import type { ReactNode } from 'react';
import { TONE_STYLES } from '@/components/site/tones';
import { cn } from '@/lib/utils/cn';

export type AdminNoticeTone = 'error' | 'warning' | 'success' | 'info';

const TONE_MAP = {
  error: TONE_STYLES.red,
  warning: TONE_STYLES.orange,
  success: TONE_STYLES.green,
  info: TONE_STYLES.blue,
} as const;

export interface AdminNoticeProps {
  tone?: AdminNoticeTone;
  title?: string;
  children?: ReactNode;
  /** Optional action (e.g. a "Tekrar dene" button) aligned to the right. */
  action?: ReactNode;
  className?: string;
}

/**
 * Inline message box for load errors, warnings and confirmations. Errors and warnings are
 * announced (`role="alert"`), the others politely (`role="status"`).
 */
export function AdminNotice({ tone = 'error', title, children, action, className }: AdminNoticeProps) {
  const styles = TONE_MAP[tone];
  const urgent = tone === 'error' || tone === 'warning';
  return (
    <div
      role={urgent ? 'alert' : 'status'}
      className={cn(
        'flex flex-wrap items-start justify-between gap-3 rounded-card border px-4 py-3 text-sm',
        styles.border,
        styles.wash,
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        {title ? <p className={cn('font-bold', styles.text)}>{title}</p> : null}
        {children ? <div className={cn(title ? 'mt-1 text-ink' : cn('font-medium', styles.text))}>{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
