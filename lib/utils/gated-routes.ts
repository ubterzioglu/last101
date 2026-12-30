import { TOOL_REGISTRY, getGatedToolHrefs } from '@/lib/tools/registry';

/**
 * Interactive tool and member-area route inventory, derived from the tool
 * registry (lib/tools/registry.ts).
 *
 * Tool URLs are indexable: an anonymous `GET /<tool>` returns 200 with
 * server-rendered intro content (description, scope, limitations, visible
 * FAQ). Calculators show the interactive tool only to logged-in users;
 * questionnaires open the first three questions to everyone.
 * Personal calculation/result APIs enforce their own authorization — this
 * list only drives routing, the sitemap and the public/protected content
 * split, never authorization itself.
 *
 * Shared between the tool pages (public intro vs. interactive tool),
 * `app/sitemap.ts` (tool URLs belong in the sitemap, member-area URLs
 * do not), `scripts/verify-seo.mjs` and the e2e smoke tests. The
 * middleware no longer redirects tool URLs (see middleware.ts).
 */
export const TOOL_PREFIXES: readonly string[] = getGatedToolHrefs();

/** Calculators: the whole tool needs a free account (server gate). */
export const LOGIN_TOOL_PREFIXES: readonly string[] = TOOL_REGISTRY.filter(
  (entry) => entry.access === 'login'
).map((entry) => entry.href);

/** Questionnaires: three open questions, then a free account (client gate). */
export const SOFT_GATED_TOOL_PREFIXES: readonly string[] = TOOL_REGISTRY.filter(
  (entry) => entry.access === 'after-3'
).map((entry) => entry.href);

/**
 * Member-area entries that redirect to the dashboard. They serve no public
 * content, must stay out of the sitemap, and are not SEO surfaces.
 */
export const MEMBER_AREA_PREFIXES = ['/software-hub'] as const;

export function matchesRoutePrefix(
  pathname: string,
  prefixes: readonly string[]
): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function isToolPath(pathname: string): boolean {
  return matchesRoutePrefix(pathname, TOOL_PREFIXES);
}

export function isMemberAreaPath(pathname: string): boolean {
  return matchesRoutePrefix(pathname, MEMBER_AREA_PREFIXES);
}
