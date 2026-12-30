import { adminErrorMessage, adminFetch } from '@/lib/admin/adminFetch';

// Fetch/parse helpers for the admin list pages; hooks/useAdminResource.ts builds on them.

/** Filter values sent as query params; missing, empty or whitespace-only values are not sent. */
export type AdminQuery = Readonly<Record<string, string | number | null | undefined>>;

/** `${url}?${params}` with every value trimmed and empty values dropped; no `?` when nothing is left. */
export function buildAdminListUrl(url: string, query?: AdminQuery): string {
  if (!query) return url;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined) continue;
    const trimmed = String(value).trim();
    if (trimmed) params.append(key, trimmed);
  }
  const search = params.toString();
  if (!search) return url;
  return `${url}${url.includes('?') ? '&' : '?'}${search}`;
}

/** GET with the admin session cookie. Rejects with an `AdminFetchError` (Turkish message) on failure. */
export async function fetchAdminList(url: string, signal?: AbortSignal): Promise<unknown> {
  return adminFetch(url, { signal });
}

/** POSTs `body` as JSON. Rejects with an `AdminFetchError` on failure; resolves with the body (or `{}`). */
export async function postAdminAction(url: string, body: unknown): Promise<unknown> {
  return adminFetch(url, { method: 'POST', body });
}

/** Message to show for a caught value. */
export function getErrorMessage(error: unknown, fallback = 'Bilinmeyen hata'): string {
  return adminErrorMessage(error, fallback);
}
