/**
 * Paths where no analytics may load or fire: the admin panel, the member
 * dashboard and the columnist panels. Login (/giris) stays measured.
 */
const PRIVATE_PREFIXES = ['/admin', '/devuser', '/kose-panel', '/kose-giris'] as const;

/** /authors/<slug>/panel and anything below it. */
const AUTHOR_PANEL = /^\/authors\/[^/]+\/panel(?:\/|$)/;

export function isPrivateAnalyticsPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const path = pathname.split(/[?#]/)[0].replace(/\/{2,}/g, '/').toLowerCase();
  if (PRIVATE_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) return true;
  return AUTHOR_PANEL.test(path);
}
