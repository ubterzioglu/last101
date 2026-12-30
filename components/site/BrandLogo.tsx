import Image from 'next/image';
import { cn } from '@/lib/utils/cn';

/**
 * Brand marks, served as sized AVIF with a WebP fallback (images.unoptimized
 * is on, so next/image does no resizing). All marks have white letters:
 * place them on the ink surface only (header, dark band, `onChip`).
 *
 * - `lockup`: word mark + slogan + mascot, 56 px tall (header).
 * - `lockupLarge`: the same lockup up to 360 px wide (dark band).
 * - `wordmark`: "ALMANYA101" only, 28 px tall by default.
 */
const VARIANTS = {
  lockup: {
    avif: '/images/brand/almanya101-logo-ink-v1.avif',
    webp: '/images/brand/almanya101-logo-ink-v1.webp',
    width: 163,
    height: 56,
  },
  lockupLarge: {
    avif: '/images/brand/almanya101-logo-ink-720-v1.avif',
    webp: '/images/brand/almanya101-logo-ink-720-v1.webp',
    width: 360,
    height: 124,
  },
  wordmark: {
    avif: '/images/brand/almanya101-wordmark-v1.avif',
    webp: '/images/brand/almanya101-wordmark-v1.webp',
    width: 120,
    height: 28,
  },
} as const;

export type BrandLogoVariant = keyof typeof VARIANTS;

interface BrandLogoProps {
  variant: BrandLogoVariant;
  alt: string;
  /** LCP candidate (header): eager load with high fetch priority, no preload of the fallback. */
  eager?: boolean;
  /** Wraps the mark in a small ink chip so it stays legible on light surfaces. */
  onChip?: boolean;
  className?: string;
  imgClassName?: string;
}

export function BrandLogo({ variant, alt, eager = false, onChip = false, className, imgClassName }: BrandLogoProps) {
  const mark = VARIANTS[variant];

  return (
    <picture
      className={cn(
        'inline-flex shrink-0',
        onChip && 'items-center rounded-tile bg-ink px-2.5 py-1.5',
        className,
      )}
    >
      <source type="image/avif" srcSet={mark.avif} />
      <Image
        src={mark.webp}
        alt={alt}
        width={mark.width}
        height={mark.height}
        unoptimized
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        className={cn('h-auto w-auto', imgClassName)}
      />
    </picture>
  );
}
