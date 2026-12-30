'use client';

import type { ReactNode } from 'react';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { Button } from '@/components/ui/Button';

export const ARCHIVE_NOTICE = 'Bu etkinlik arşivde, kayıtlar salt okunur.';

interface LoadStateProps {
  loaded: boolean;
  loading: boolean;
  error: string;
  onRetry: () => void;
  /** Rendered once the first load finished without an error. */
  children: ReactNode;
}

/**
 * Loading, error and content states of a section: the content (and so any empty state inside it)
 * renders only after the first request has finished.
 */
export function LoadState({ loaded, loading, error, onRetry, children }: LoadStateProps) {
  if (error) {
    return (
      <AdminNotice
        title="Kayıtlar yüklenemedi"
        action={
          <Button type="button" variant="outline" size="sm" onClick={onRetry} disabled={loading}>
            Tekrar dene
          </Button>
        }
      >
        {error}
      </AdminNotice>
    );
  }
  if (!loaded) {
    return (
      <p role="status" className="py-10 text-center text-sm text-muted">
        Yükleniyor...
      </p>
    );
  }
  return <>{children}</>;
}

/** Section heading row: title on the left, optional actions on the right. */
export function SectionHeading({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-extrabold tracking-tight text-ink">{title}</h2>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
