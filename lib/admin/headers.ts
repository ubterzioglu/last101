// Header names used by server-to-server calls from admin routes. Admin, corner admin and corner
// author authentication no longer use headers: they use the HttpOnly session cookies in
// `lib/admin/session.ts`.

/** Shared secret header for the Supabase Edge Functions (news-ingest, service-finder-scan). */
export const PIPELINE_SECRET_HEADER = 'x-pipeline-secret';
