/**
 * Permanent redirects for DevUser pages removed on 2026-12-30 (past events,
 * duplicate admin entry points and broken aliases). Listed before the main
 * redirect table in next.config.ts so `/devuser/<slug>` and the old static
 * `/devuser/<slug>.html` URLs reach the final page in one hop.
 *
 * Relative imports only: next.config.ts cannot use the `@/` alias.
 */
import type { RedirectRule } from './redirects';

const REMOVED_DEVUSER_PAGES: ReadonlyArray<readonly [slug: string, destination: string]> = [
  // Old admin entry points: the admin panel lives at /admin.
  ['ubt', '/admin'],
  ['dad', '/admin'],
  ['devuseradmin', '/admin'],
  ['disad', '/admin'],
  // Aliases that pointed at non-existent /devuser/devuser/* paths.
  ['devuser', '/devuser/du'],
  ['devuserlist', '/devuser/list'],
  // Past events (spring 2026) whose pages and APIs were removed.
  ['e1', '/devuser/dev'],
  ['e1a', '/devuser/dev'],
  ['e2', '/devuser/dev'],
  ['e2a', '/devuser/dev'],
  ['tavla', '/devuser/dev'],
  ['typing', '/devuser/dev'],
  ['vct', '/devuser/dev'],
];

export const removedDevuserRedirects: readonly RedirectRule[] = REMOVED_DEVUSER_PAGES.flatMap(
  ([slug, destination]) => [
    { source: `/devuser/${slug}`, destination, permanent: true },
    { source: `/devuser/${slug}.html`, destination, permanent: true },
  ]
);
