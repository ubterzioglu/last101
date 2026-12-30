import Link from 'next/link';
import type { ReactNode } from 'react';
import { TONE_STYLES } from '@/components/site/tones';
import type { SiteTone } from '@/components/site/tones';
import { cn } from '@/lib/utils/cn';

interface AdminStatCardProps {
  label: string;
  value: ReactNode;
  /** Kartın gittiği admin sayfası; verilmezse kart tıklanamaz. */
  href?: string;
  /** Değerin rengi: TONE_STYLES anahtarı. */
  tone: SiteTone;
  /** Değerin altındaki kısa açıklama. */
  hint?: string;
  className?: string;
}

const CARD_CLASS = 'flex flex-col items-start rounded-card border border-line bg-white p-5 text-left';

/** Özet sayı kartı: etiket ve büyük değer. `href` varsa tüm kart bağlantıdır. */
export function AdminStatCard({ label, value, href, tone, hint, className }: AdminStatCardProps) {
  const body = (
    <>
      <span className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</span>
      <span className={cn('mt-3 text-[28px] font-extrabold leading-none tabular-nums', TONE_STYLES[tone].text)}>{value}</span>
      {hint ? <span className="mt-2 text-xs text-muted">{hint}</span> : null}
      {href ? (
        <span className="mt-4 text-sm font-semibold text-brand-700 underline-offset-4 group-hover:underline">Görüntüle</span>
      ) : null}
    </>
  );

  if (!href) return <div className={cn(CARD_CLASS, className)}>{body}</div>;

  return (
    <Link href={href} className={cn('group transition-colors hover:border-ink/30', CARD_CLASS, className)}>
      {body}
    </Link>
  );
}
