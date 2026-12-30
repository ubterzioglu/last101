import { test, expect } from '@playwright/test';

/**
 * Admin panel smoke, anonymous only (no credentials, no writes):
 * - /admin renders the login card,
 * - protected admin pages send the visitor to /admin?next=... instead of rendering content,
 * - the session endpoint answers without a cookie and admin APIs refuse anonymous calls.
 */

test('login card renders with a labelled password field', async ({ page }) => {
  await page.goto('/admin');
  await expect(page.getByRole('heading', { level: 1, name: 'Admin Paneli' })).toBeVisible();
  const password = page.getByLabel('Şifre');
  await expect(password).toHaveAttribute('type', 'password');
  await expect(password).not.toHaveAttribute('placeholder', /•/);
  await expect(page.getByRole('button', { name: 'Giriş Yap' })).toBeVisible();
  // No admin navigation without a session.
  await expect(page.getByRole('navigation', { name: 'Admin bölümleri' })).toHaveCount(0);
});

test('an expired session shows the notice on the login card', async ({ page }) => {
  await page.goto('/admin?expired=1');
  await expect(page.getByText('Oturumun sona erdi, lütfen tekrar giriş yap.')).toBeVisible();
});

const PROTECTED_PAGES = [
  '/admin/haberler',
  '/admin/uyeler',
  '/admin/hizmet-rehberi',
  '/admin/recruitment-agencies',
  '/admin/guvenlik-notlari',
  '/admin/software-hub',
  '/admin/yazi-dizisi',
  '/admin/araclar',
  '/admin/rehber',
];

for (const path of PROTECTED_PAGES) {
  test(`anon ${path} redirects to the login with next`, async ({ page }) => {
    await page.goto(path);
    await page.waitForURL((url) => url.pathname === '/admin' && url.searchParams.get('next') === path);
    await expect(page.getByLabel('Şifre')).toBeVisible();
  });
}

test('session endpoint reports no session without a cookie', async ({ request }) => {
  const response = await request.get('/api/admin/session');
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({ authenticated: false });
});

for (const path of ['/api/admin/summary', '/api/admin/audit', '/api/members-admin-list']) {
  test(`anon GET ${path} is refused`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.status()).toBeGreaterThanOrEqual(400);
  });
}

test('a cross-site login attempt is refused', async ({ request }) => {
  const response = await request.post('/api/admin/session', {
    data: { password: 'x' },
    headers: { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site' },
  });
  expect(response.status()).toBe(403);
});
