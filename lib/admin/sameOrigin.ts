interface RequestLike {
  headers: { get(name: string): string | null };
}

function hostOf(url: string | undefined | null): string {
  if (!url) return '';
  try {
    return new URL(url).host.toLowerCase();
  } catch {
    return '';
  }
}

/**
 * CSRF defence for cookie-authenticated mutations. A browser request is accepted when its
 * `Origin` host matches the host it was sent to (or the configured site URL) and
 * `Sec-Fetch-Site` is not `cross-site` / `same-site`. Requests without either header are not
 * browser-initiated cross-site requests (a browser always sends Origin on POST/PATCH/DELETE), so
 * they cannot ride a victim's cookie and are allowed.
 */
export function isSameOriginRequest(req: RequestLike, siteUrl: string | undefined = process.env.NEXT_PUBLIC_SITE_URL): boolean {
  const fetchSite = req.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') return false;

  const origin = req.headers.get('origin');
  if (!origin) return true;
  if (origin === 'null') return false;

  const originHost = hostOf(origin);
  if (!originHost) return false;

  const allowedHosts = new Set(
    [req.headers.get('x-forwarded-host'), req.headers.get('host'), hostOf(siteUrl)]
      .flatMap((value) => String(value || '').split(','))
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean),
  );
  return allowedHosts.has(originHost);
}
