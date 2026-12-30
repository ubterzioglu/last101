import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { withAdmin } from '@/lib/admin/withAuth';
import { serviceNotConfiguredResponse } from '@/lib/admin/errors';
import { countCreatedSince, listAllAuthUsers } from '@/lib/admin/authUsers';
import type { AdminSummary, AdminSummaryLastRun, SummaryCount } from '@/lib/admin/summary';
import { tryCreateServiceClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

type CountBuilder = (client: SupabaseClient) => PromiseLike<{ count: number | null; error: unknown }>;

const head = { count: 'exact' as const, head: true };

const COUNTS: Record<string, CountBuilder> = {
  newsPendingReview: (c) => c.from('news_posts').select('id', head).eq('status', 'pending_review'),
  newsFailingSources: (c) =>
    c.from('news_sources').select('id', head).eq('is_active', true).not('last_error', 'is', null),
  securityOpen: (c) => c.from('security_notes').select('id', head).eq('status', 'open'),
  securityCritical: (c) =>
    c.from('security_notes').select('id', head).eq('severity', 'critical').in('status', ['open', 'in_progress']),
  pendingDevusers: (c) => c.from('devuser').select('id', head).eq('approval_status', 'pending'),
  pendingProviders: (c) => c.from('provider_submissions').select('id', head).eq('status', 'pending'),
  serviceFinderPending: (c) =>
    c.from('service_finder_candidates').select('id', head).in('review_status', ['pending', 'needs_edit']),
  openBrokenLinks: (c) => c.from('broken_link_reports').select('id', head).eq('status', 'open'),
  cornerDrafts: (c) => c.from('corner_posts').select('id', head).eq('status', 'draft'),
  promote: (c) => c.from('promote_participants').select('id', head).or('approved.is.null,approved.eq.false'),
  cvopt: (c) => c.from('cvopt_participants').select('id', head).or('approved.is.null,approved.eq.false'),
  discussion: (c) => c.from('feedback_submissions').select('id', head).eq('status', 'pending'),
  founders: (c) =>
    c.from('founder_submissions').select('id', head).or('status.is.null,status.not.in.(approved,rejected)'),
};

async function runCount(client: SupabaseClient, key: string, failed: string[]): Promise<SummaryCount> {
  try {
    const { count, error } = await COUNTS[key](client);
    if (error) throw error;
    return Number(count || 0);
  } catch (error) {
    failed.push(key);
    console.error(`[admin-summary] ${key}:`, error);
    return null;
  }
}

/** Before the broken-link status migration runs, every report counts as open. */
async function countOpenBrokenLinks(client: SupabaseClient, failed: string[]): Promise<SummaryCount> {
  const { count, error } = await COUNTS.openBrokenLinks(client);
  if (!error) return Number(count || 0);
  const fallback = await client.from('broken_link_reports').select('id', head);
  if (fallback.error) {
    failed.push('openBrokenLinks');
    return null;
  }
  return Number(fallback.count || 0);
}

/**
 * One request for every "needs attention" number in the panel: dashboard queue list, sidebar
 * badges and Software Hub card badges. Each count fails independently (null + listed in failed).
 */
export const GET = withAdmin(async () => {
  const client = tryCreateServiceClient();
  if (!client) return serviceNotConfiguredResponse();

  const failed: string[] = [];
  const count = (key: string) => runCount(client, key, failed);

  const lastRunQuery = client
    .from('news_ingest_runs')
    .select('status, trigger_type, started_at, finished_at, error_count')
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const settingsQuery = client.from('news_pipeline_settings').select('pipeline_enabled').eq('id', true).maybeSingle();
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const newMembersQuery = listAllAuthUsers(client)
    .then((users) => countCreatedSince(users, weekAgo))
    .catch((error) => {
      failed.push('newThisWeek');
      console.error('[admin-summary] newThisWeek:', error);
      return null;
    });

  const [
    pendingReview,
    failingSources,
    securityOpen,
    securityCritical,
    pendingDevusers,
    pendingProviders,
    serviceFinderPending,
    openBrokenLinks,
    cornerDrafts,
    promote,
    cvopt,
    discussion,
    founders,
    lastRunResult,
    settingsResult,
    newThisWeek,
  ] = await Promise.all([
    count('newsPendingReview'),
    count('newsFailingSources'),
    count('securityOpen'),
    count('securityCritical'),
    count('pendingDevusers'),
    count('pendingProviders'),
    count('serviceFinderPending'),
    countOpenBrokenLinks(client, failed),
    count('cornerDrafts'),
    count('promote'),
    count('cvopt'),
    count('discussion'),
    count('founders'),
    lastRunQuery,
    settingsQuery,
    newMembersQuery,
  ]);

  if (lastRunResult.error) failed.push('lastRun');
  if (settingsResult.error) failed.push('pipelineSettings');

  const summary: AdminSummary = {
    generatedAt: new Date().toISOString(),
    news: {
      pendingReview,
      failingSources,
      pipelineEnabled: settingsResult.error ? null : (settingsResult.data?.pipeline_enabled ?? null),
      lastRun: (lastRunResult.data as AdminSummaryLastRun | null) ?? null,
      lastRunError: Boolean(lastRunResult.error),
    },
    security: { open: securityOpen, critical: securityCritical },
    members: { pendingDevusers, newThisWeek },
    directories: { pendingProviders, serviceFinderPending, openBrokenLinks },
    corner: { drafts: cornerDrafts },
    events: { promote, cvopt, discussion, founders },
    failed,
  };

  return NextResponse.json(summary, { headers: { 'Cache-Control': 'no-store' } });
});
