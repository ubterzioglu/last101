import type { NextRequest } from 'next/server';
import { tryCreateServiceClient } from '@/lib/supabase/admin';
import { getClientIp, hashIp } from '@/lib/admin/clientIp';

const AUDIT_TABLE = 'admin_audit_log';

export interface AdminAuditEntry {
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: Record<string, unknown> | null;
}

export interface AdminAuditRow {
  id: number;
  created_at: string;
  actor: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
}

const SECRET_KEY_PATTERN = /pass(word)?|secret|token|salt|hash|key|authorization|cookie/i;
const BULKY_KEY_PATTERN = /^(content|bio_?content|bioContent|summary|description|raw|config|log_json|data)$/i;
const MAX_DETAIL_KEYS = 24;
const MAX_STRING_LENGTH = 200;

/** Drops secrets and bulky fields, truncates long strings and caps nesting, for `details`. */
export function sanitizeAuditDetails(value: unknown, depth = 0): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>).slice(0, MAX_DETAIL_KEYS)) {
    if (SECRET_KEY_PATTERN.test(key)) continue;
    if (BULKY_KEY_PATTERN.test(key)) {
      if (raw !== undefined && raw !== null && raw !== '') result[key] = '[gizlendi]';
      continue;
    }
    if (typeof raw === 'string') result[key] = raw.length > MAX_STRING_LENGTH ? `${raw.slice(0, MAX_STRING_LENGTH)}…` : raw;
    else if (typeof raw === 'number' || typeof raw === 'boolean' || raw === null) result[key] = raw;
    else if (Array.isArray(raw)) result[key] = raw.length > 10 ? `[${raw.length} öğe]` : raw.filter((item) => typeof item !== 'object');
    else if (typeof raw === 'object' && depth < 1) result[key] = sanitizeAuditDetails(raw, depth + 1);
  }
  return result;
}

/**
 * Writes one audit row. Never throws: a failed audit write is logged and must not undo or fail an
 * already committed admin change.
 */
export async function recordAdminAudit(
  request: NextRequest | null,
  actor: string,
  entry: AdminAuditEntry,
): Promise<void> {
  try {
    const supabase = tryCreateServiceClient();
    if (!supabase) return;
    const ipHash = request ? hashIp(getClientIp(request.headers)) : null;
    const { error } = await supabase.from(AUDIT_TABLE).insert({
      actor: String(actor || 'admin').slice(0, 120),
      action: String(entry.action || 'update').slice(0, 80),
      entity_type: String(entry.entityType || 'unknown').slice(0, 80),
      entity_id: entry.entityId === undefined || entry.entityId === null ? null : String(entry.entityId).slice(0, 120),
      details: sanitizeAuditDetails(entry.details ?? {}),
      ip_hash: ipHash,
    });
    if (error) console.error('[admin-audit] insert failed:', error.message);
  } catch (error) {
    console.error('[admin-audit] insert failed:', error);
  }
}

const ENTITY_BY_PATH: ReadonlyArray<readonly [RegExp, string]> = [
  [/^\/api\/admin\/news\/posts/, 'news_post'],
  [/^\/api\/admin\/news\/sources/, 'news_source'],
  [/^\/api\/admin\/news\/settings/, 'news_settings'],
  [/^\/api\/admin\/news\/pipeline/, 'news_pipeline'],
  [/^\/api\/admin\/news\/upload/, 'news_upload'],
  [/^\/api\/admin\/security-notes/, 'security_note'],
  [/^\/api\/admin\/service-finder\/jobs/, 'service_finder_job'],
  [/^\/api\/admin\/service-finder\/candidates/, 'service_finder_candidate'],
  [/^\/api\/admin\/session/, 'admin_session'],
  [/^\/api\/corner-admin-upload/, 'corner_upload'],
  [/^\/api\/corner-admin/, 'corner'],
  [/^\/api\/devuser-dis-admin/, 'discussion'],
  [/^\/api\/devuser-admin/, 'devuser'],
  [/^\/api\/participant-admin-bracket/, 'bracket'],
  [/^\/api\/participant-admin/, 'participant'],
  [/^\/api\/founder-event-admin/, 'founder_event'],
  [/^\/api\/founder-submissions-admin/, 'founder_submission'],
  [/^\/api\/provider-submissions-admin/, 'provider_submission'],
  [/^\/api\/recruitment-agencies-admin/, 'recruitment_agency'],
  [/^\/api\/broken-link-reports-admin/, 'broken_link_report'],
  [/^\/api\/meeting-attendance/, 'meeting_attendance'],
];

const VERB_SEGMENTS = new Set(['publish', 'reject', 'archive', 'feature', 'run', 'test', 'upload', 'reset']);

/** Entity type for an admin API path, e.g. `/api/admin/news/posts/1/publish` -> `news_post`. */
export function auditEntityForPath(pathname: string): string {
  for (const [pattern, entity] of ENTITY_BY_PATH) if (pattern.test(pathname)) return entity;
  const segments = pathname.split('/').filter(Boolean);
  return (segments[segments.length - 1] || 'unknown').replace(/-/g, '_');
}

/** Action for an automatic audit row: `body.action`, a verb path segment, or the HTTP method. */
export function auditActionFor(method: string, pathname: string, body: Record<string, unknown> | null): string {
  const bodyAction = typeof body?.action === 'string' ? body.action.trim().toLowerCase() : '';
  if (bodyAction) return bodyAction.slice(0, 80);
  const last = pathname.split('/').filter(Boolean).pop() || '';
  if (VERB_SEGMENTS.has(last)) return last;
  const upper = method.toUpperCase();
  if (upper === 'POST') return 'create';
  if (upper === 'DELETE') return 'delete';
  return 'update';
}

export async function listRecentAdminAudit(limit = 15): Promise<AdminAuditRow[]> {
  const supabase = tryCreateServiceClient();
  if (!supabase) throw new Error('Service not configured');
  const { data, error } = await supabase
    .from(AUDIT_TABLE)
    .select('id, created_at, actor, action, entity_type, entity_id, details')
    .order('created_at', { ascending: false })
    .limit(Math.min(Math.max(limit, 1), 100));
  if (error) throw error;
  return (data || []) as AdminAuditRow[];
}
