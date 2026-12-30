import 'server-only';

import { NextResponse } from 'next/server';

export const GENERIC_PUBLIC_ERROR = 'İşlem şu anda tamamlanamadı. Lütfen biraz sonra tekrar dene.';

/**
 * Logs the real error on the server and returns a generic Turkish message, so
 * database and driver details never reach unauthenticated callers.
 */
export function publicErrorResponse(
  context: string,
  error: unknown,
  options: { message?: string; status?: number; headers?: HeadersInit } = {}
): NextResponse {
  console.error(`[${context}]`, error);
  return NextResponse.json(
    { error: options.message ?? GENERIC_PUBLIC_ERROR },
    { status: options.status ?? 500, headers: options.headers }
  );
}
