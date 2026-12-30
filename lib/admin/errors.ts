import { NextResponse } from 'next/server';

/** Generic Turkish messages for admin API failures; raw database messages never reach the client. */
export const ADMIN_ERROR_MESSAGES = {
  server: 'İşlem sırasında sunucu hatası oluştu.',
  notConfigured: 'Sunucu yapılandırması eksik (Supabase servis anahtarı).',
  invalidJson: 'Geçersiz istek gövdesi.',
  duplicate: 'Bu kayıt zaten mevcut.',
  invalidValue: 'Girilen değerlerden biri geçersiz.',
  notFound: 'Kayıt bulunamadı.',
  foreignKey: 'Bu kayıt başka kayıtlarla ilişkili olduğu için işlem yapılamadı.',
} as const;

export class AdminInputError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
    this.name = 'AdminInputError';
  }
}

interface PostgrestLikeError {
  code?: unknown;
  message?: unknown;
  details?: unknown;
}

/** Maps a Supabase/PostgREST error to a safe status + Turkish message (null when unknown). */
export function mapDatabaseError(error: unknown): { status: number; message: string } | null {
  if (!error || typeof error !== 'object' || !('code' in error)) return null;
  const { code } = error as PostgrestLikeError;
  if (code === '23505') return { status: 409, message: ADMIN_ERROR_MESSAGES.duplicate };
  if (code === '23503') return { status: 409, message: ADMIN_ERROR_MESSAGES.foreignKey };
  if (code === '23514' || code === '23502' || code === '22P02' || code === '22001') {
    return { status: 400, message: ADMIN_ERROR_MESSAGES.invalidValue };
  }
  if (code === 'PGRST116') return { status: 404, message: ADMIN_ERROR_MESSAGES.notFound };
  return null;
}

/**
 * Standard admin route error response: input errors keep their message, known database errors
 * get a safe Turkish message, everything else is logged server-side and returned as a generic 500.
 */
export function adminErrorResponse(error: unknown, context: string): NextResponse {
  if (error instanceof AdminInputError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof SyntaxError) {
    return NextResponse.json({ error: ADMIN_ERROR_MESSAGES.invalidJson }, { status: 400 });
  }
  if (error instanceof Error && error.name === 'ServiceClientConfigError') {
    return NextResponse.json({ error: ADMIN_ERROR_MESSAGES.notConfigured }, { status: 503 });
  }
  const mapped = mapDatabaseError(error);
  if (mapped) {
    console.error(`[admin] ${context}:`, error);
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }
  console.error(`[admin] ${context} failed:`, error);
  return NextResponse.json({ error: ADMIN_ERROR_MESSAGES.server }, { status: 500 });
}

export function serviceNotConfiguredResponse(): NextResponse {
  return NextResponse.json({ error: ADMIN_ERROR_MESSAGES.notConfigured }, { status: 503 });
}
