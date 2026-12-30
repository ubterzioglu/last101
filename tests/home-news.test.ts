import { describe, expect, it } from 'vitest';
import { HOME_NEWS_MAX_AGE_DAYS, hasFreshHomeNews } from '@/components/home/home-news';

const NOW = new Date('2026-12-30T12:00:00Z');
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

describe('hasFreshHomeNews', () => {
  it('is false without items', () => {
    expect(hasFreshHomeNews([], NOW)).toBe(false);
  });

  it('is true when the newest item is inside the window', () => {
    expect(hasFreshHomeNews([{ publishedAt: daysAgo(40) }, { publishedAt: daysAgo(2) }], NOW)).toBe(true);
  });

  it('is false when every item is older than the window', () => {
    expect(hasFreshHomeNews([{ publishedAt: daysAgo(HOME_NEWS_MAX_AGE_DAYS + 1) }], NOW)).toBe(false);
  });

  it('ignores invalid and future dates', () => {
    expect(hasFreshHomeNews([{ publishedAt: 'not-a-date' }, { publishedAt: '' }], NOW)).toBe(false);
    expect(hasFreshHomeNews([{ publishedAt: daysAgo(-3) }], NOW)).toBe(false);
  });

  it('honours a custom window', () => {
    expect(hasFreshHomeNews([{ publishedAt: daysAgo(10) }], NOW, 7)).toBe(false);
  });
});
