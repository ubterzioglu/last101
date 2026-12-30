import { describe, expect, it } from 'vitest';
import { badgeCountsFromSummary, buildPendingTasks, type AdminSummary } from '@/lib/admin/summary';
import { auditActionLabel, auditEntityLabel, newsHistoryLabel } from '@/lib/admin/auditLabels';
import { formatDuration } from '@/lib/admin/format';

function summary(overrides: Partial<AdminSummary> = {}): AdminSummary {
  return {
    generatedAt: '2026-12-30T12:00:00.000Z',
    news: { pendingReview: 4, failingSources: 0, pipelineEnabled: true, lastRun: null, lastRunError: false },
    security: { open: 2, critical: 1 },
    members: { pendingDevusers: 0, newThisWeek: 7 },
    directories: { pendingProviders: 3, serviceFinderPending: null, openBrokenLinks: 1 },
    corner: { drafts: 0 },
    events: { promote: 1, cvopt: 0, discussion: 2, founders: 0 },
    failed: ['serviceFinderPending'],
    ...overrides,
  };
}

describe('buildPendingTasks', () => {
  it('lists waiting work first by priority, then failed counts, then empty queues', () => {
    const tasks = buildPendingTasks(summary());
    const keys = tasks.map((task) => task.key);
    expect(keys[0]).toBe('security-critical');
    expect(keys.indexOf('news-review')).toBeLessThan(keys.indexOf('providers'));
    const failedIndex = keys.indexOf('service-finder');
    expect(tasks.slice(0, failedIndex).every((task) => (task.count ?? 0) > 0)).toBe(true);
    expect(tasks.slice(failedIndex + 1).every((task) => task.count === 0)).toBe(true);
  });

  it('deep-links every task into the admin panel', () => {
    for (const task of buildPendingTasks(summary())) expect(task.href.startsWith('/admin')).toBe(true);
    const review = buildPendingTasks(summary()).find((task) => task.key === 'news-review');
    expect(review?.href).toContain('status=pending_review');
  });
});

describe('badgeCountsFromSummary', () => {
  it('sums the queues per sidebar section and treats failed counts as 0', () => {
    expect(badgeCountsFromSummary(summary())).toEqual({
      haberler: 4,
      uyeler: 0,
      etkinlikler: 3,
      hizmet: 3,
      ajanslar: 1,
      security: 2,
    });
    expect(badgeCountsFromSummary(null)).toEqual({});
  });
});

describe('audit labels', () => {
  it('translates actions, entities and news history types', () => {
    expect(auditActionLabel('publish')).toBe('Yayınladı');
    expect(auditActionLabel('custom_action')).toBe('Custom action');
    expect(auditEntityLabel('news_post')).toBe('Haber');
    expect(newsHistoryLabel('reject')).toBe('Reddedildi');
  });
});

describe('formatDuration', () => {
  it('formats run durations', () => {
    expect(formatDuration('2026-12-30T12:00:00Z', '2026-12-30T12:00:00.500Z')).toBe('500 ms');
    expect(formatDuration('2026-12-30T12:00:00Z', '2026-12-30T12:03:05Z')).toBe('3 dk 5 sn');
    expect(formatDuration('2026-12-30T12:00:00Z', null)).toBe('-');
  });
});
