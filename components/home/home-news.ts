/** The home page shows news only while the newest item is at most this old. */
export const HOME_NEWS_MAX_AGE_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * True when the newest valid, non-future publication date is within
 * HOME_NEWS_MAX_AGE_DAYS. Stale news is left off the home page instead of
 * being presented as current.
 */
export function hasFreshHomeNews(
  items: ReadonlyArray<{ publishedAt: string }>,
  now: Date = new Date(),
  maxAgeDays: number = HOME_NEWS_MAX_AGE_DAYS,
): boolean {
  const nowMs = now.getTime();
  const newest = items.reduce((latest, item) => {
    const publishedMs = Date.parse(item.publishedAt);
    return Number.isFinite(publishedMs) && publishedMs <= nowMs ? Math.max(latest, publishedMs) : latest;
  }, -Infinity);

  return newest >= nowMs - maxAgeDays * DAY_MS;
}
