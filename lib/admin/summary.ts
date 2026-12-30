/**
 * Shape of GET /api/admin/summary and the helpers that turn it into dashboard rows and sidebar
 * badges. Client-safe: no server imports. A count of `null` means "could not be loaded"; the UI
 * shows an error state for it instead of a misleading 0.
 */

export type SummaryCount = number | null;

export interface AdminSummaryLastRun {
  status: 'running' | 'success' | 'partial' | 'failed' | string;
  trigger_type: string;
  started_at: string;
  finished_at: string | null;
  error_count: number;
}

export interface AdminSummary {
  generatedAt: string;
  news: {
    pendingReview: SummaryCount;
    failingSources: SummaryCount;
    pipelineEnabled: boolean | null;
    lastRun: AdminSummaryLastRun | null;
    lastRunError: boolean;
  };
  security: { open: SummaryCount; critical: SummaryCount };
  members: { pendingDevusers: SummaryCount; newThisWeek: SummaryCount };
  directories: {
    pendingProviders: SummaryCount;
    serviceFinderPending: SummaryCount;
    openBrokenLinks: SummaryCount;
  };
  corner: { drafts: SummaryCount };
  events: {
    promote: SummaryCount;
    cvopt: SummaryCount;
    discussion: SummaryCount;
    founders: SummaryCount;
  };
  /** Keys whose query failed, for logging and a single dashboard notice. */
  failed: string[];
}

export type PendingTaskTone = 'red' | 'orange' | 'yellow' | 'blue' | 'green';

export interface PendingTask {
  key: string;
  label: string;
  /** Short context line under the label. */
  detail: string;
  count: SummaryCount;
  href: string;
  tone: PendingTaskTone;
  /** Lower sorts first among tasks with work waiting. */
  priority: number;
}

export function isFailedRun(run: AdminSummaryLastRun | null): boolean {
  return Boolean(run && (run.status === 'failed' || run.status === 'partial'));
}

/**
 * Dashboard "Bekleyen işler": every queue with its deep link. Tasks with waiting work come first
 * (by priority, then count), failed counts next, empty queues last.
 */
export function buildPendingTasks(summary: AdminSummary): PendingTask[] {
  const tasks: PendingTask[] = [
    {
      key: 'security-critical',
      label: 'Kritik güvenlik notları',
      detail: 'Açık veya üzerinde çalışılan kritik notlar',
      count: summary.security.critical,
      href: '/admin/guvenlik-notlari?severity=critical',
      tone: 'red',
      priority: 0,
    },
    {
      key: 'news-sources',
      label: 'Hata veren haber kaynakları',
      detail: 'Son çekimde hata kaydı olan aktif kaynaklar',
      count: summary.news.failingSources,
      href: '/admin/haberler?tab=kaynaklar',
      tone: 'orange',
      priority: 1,
    },
    {
      key: 'news-review',
      label: 'Onay bekleyen haberler',
      detail: 'Haber kuyruğunda incelenecek taslaklar',
      count: summary.news.pendingReview,
      href: '/admin/haberler?tab=kuyruk&status=pending_review',
      tone: 'yellow',
      priority: 2,
    },
    {
      key: 'devusers',
      label: 'Onay bekleyen DevUser profilleri',
      detail: 'Üyeler sayfasında onayla veya reddet',
      count: summary.members.pendingDevusers,
      href: '/admin/uyeler?tab=devuser&status=pending',
      tone: 'blue',
      priority: 3,
    },
    {
      key: 'providers',
      label: 'Hizmet rehberi önerileri',
      detail: 'Kullanıcıların gönderdiği uzman önerileri',
      count: summary.directories.pendingProviders,
      href: '/admin/hizmet-rehberi?tab=oneriler&status=pending',
      tone: 'red',
      priority: 4,
    },
    {
      key: 'service-finder',
      label: 'Otomatik tarama adayları',
      detail: 'İncelenmeyi bekleyen tarama sonuçları',
      count: summary.directories.serviceFinderPending,
      href: '/admin/hizmet-rehberi?tab=otomatik-tarama',
      tone: 'red',
      priority: 5,
    },
    {
      key: 'broken-links',
      label: 'Açık kırık link bildirimleri',
      detail: 'İşe alım ajanslarına gelen bildirimler',
      count: summary.directories.openBrokenLinks,
      href: '/admin/recruitment-agencies?tab=bildirimler',
      tone: 'orange',
      priority: 6,
    },
    {
      key: 'security-open',
      label: 'Açık güvenlik notları',
      detail: 'Henüz ele alınmamış notlar',
      count: summary.security.open,
      href: '/admin/guvenlik-notlari?status=open',
      tone: 'red',
      priority: 7,
    },
    {
      key: 'founders',
      label: 'Founder başvuruları',
      detail: 'Etkinlikler altında bekleyen başvurular',
      count: summary.events.founders,
      href: '/admin/software-hub?section=founders',
      tone: 'green',
      priority: 8,
    },
    {
      key: 'discussion',
      label: 'Tartışma mesajları',
      detail: 'Onay bekleyen geri bildirimler',
      count: summary.events.discussion,
      href: '/admin/software-hub?section=discussion',
      tone: 'green',
      priority: 9,
    },
    {
      key: 'promote',
      label: 'Tanıtım başvuruları',
      detail: 'Onay bekleyen tanıtım katılımcıları',
      count: summary.events.promote,
      href: '/admin/software-hub?section=promote',
      tone: 'green',
      priority: 10,
    },
    {
      key: 'cvopt',
      label: 'CV optimizasyonu başvuruları',
      detail: 'Onay bekleyen CV katılımcıları',
      count: summary.events.cvopt,
      href: '/admin/software-hub?section=cvopt',
      tone: 'green',
      priority: 11,
    },
    {
      key: 'corner-drafts',
      label: 'Blog taslakları',
      detail: 'Yayınlanmamış köşe yazıları',
      count: summary.corner.drafts,
      href: '/admin/yazi-dizisi?status=draft',
      tone: 'blue',
      priority: 12,
    },
  ];

  const bucket = (task: PendingTask) => (task.count === null ? 1 : task.count > 0 ? 0 : 2);
  return tasks.sort((a, b) => bucket(a) - bucket(b) || a.priority - b.priority);
}

export type AdminBadgeKey = 'haberler' | 'uyeler' | 'etkinlikler' | 'hizmet' | 'ajanslar' | 'security';
export type AdminBadgeCounts = Partial<Record<AdminBadgeKey, number>>;

function sum(...values: SummaryCount[]): number {
  return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}

/** Sidebar badge numbers derived from the summary (failed counts contribute 0). */
export function badgeCountsFromSummary(summary: AdminSummary | null): AdminBadgeCounts {
  if (!summary) return {};
  return {
    haberler: sum(summary.news.pendingReview),
    uyeler: sum(summary.members.pendingDevusers),
    etkinlikler: sum(summary.events.promote, summary.events.cvopt, summary.events.discussion, summary.events.founders),
    hizmet: sum(summary.directories.pendingProviders, summary.directories.serviceFinderPending),
    ajanslar: sum(summary.directories.openBrokenLinks),
    security: sum(summary.security.open),
  };
}
