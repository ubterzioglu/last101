'use client';

import { adminFetch } from '@/lib/admin/adminFetch';

/** JSON request for the news admin APIs; errors are `AdminFetchError` with a Turkish message. */
export async function adminJsonFetch<T>(input: string, init: Omit<RequestInit, 'body'> & { body?: unknown } = {}): Promise<T> {
  const { body, ...rest } = init;
  // Callers used to pass JSON.stringify(...) strings; parse them back so adminFetch sets the header.
  let payload = body;
  if (typeof body === 'string') {
    try {
      payload = JSON.parse(body);
    } catch {
      payload = body;
    }
  }
  return adminFetch<T>(input, { ...rest, body: payload });
}

export function toDateTimeLocalValue(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}
