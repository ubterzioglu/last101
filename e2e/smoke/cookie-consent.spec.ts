import { expect, test } from '@playwright/test';

/**
 * Analitik izin akışı: Google Analytics ve Microsoft Clarity yalnızca açık
 * kabul sonrası yüklenir; ret sonrası yüklenmez; tercih kalıcıdır ve alt
 * bilgiden geri alınabilir. GoatCounter çerezsiz sayım yapar ve izin
 * gerektirmez. Özel alanlarda (/admin, /devuser, köşe paneli) hiçbir
 * analitik betik yüklenmez.
 */
const CONSENT_HOSTS = ['googletagmanager.com', 'google-analytics.com', 'clarity.ms'];
const ALL_ANALYTIC_HOSTS = [...CONSENT_HOSTS, 'gc.zgo.at', 'goatcounter.com'];

function matching(urls: string[], hosts: string[]) {
  return urls.filter((u) => hosts.some((host) => u.includes(host)));
}

const banner = (page: import('@playwright/test').Page) =>
  page.getByRole('region', { name: 'Çerez ve analitik tercihleri' });

test('izin öncesi ve ret sonrası izne bağlı analitik istek yapılmaz', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (req) => requests.push(req.url()));

  await page.goto('/');
  await expect(banner(page)).toBeVisible();
  expect(matching(requests, CONSENT_HOSTS)).toHaveLength(0);

  await page.getByRole('button', { name: 'Reddet' }).click();
  await expect(banner(page)).toBeHidden();

  await page.reload();
  await page.waitForLoadState('networkidle');
  expect(matching(requests, CONSENT_HOSTS)).toHaveLength(0);
  await expect(banner(page)).toBeHidden();
});

test('kabul sonrası betikler yüklenir, tercih kalıcıdır ve geri alınabilir', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (req) => requests.push(req.url()));

  await page.goto('/');
  await page.getByRole('button', { name: 'Kabul et' }).click();

  await expect.poll(() => matching(requests, CONSENT_HOSTS).length).toBeGreaterThan(0);

  await page.reload();
  await expect(banner(page)).toBeHidden();

  await page.getByRole('button', { name: 'Çerez tercihleri' }).click();
  await page.waitForLoadState('domcontentloaded');
  await expect(banner(page)).toBeVisible();
});

test('admin panelinde, izin verilmiş olsa bile, hiçbir analitik betik yüklenmez', async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      'a101-analitik-izin',
      JSON.stringify({ analytics: true, decidedAt: new Date().toISOString() }),
    );
  });
  const requests: string[] = [];
  page.on('request', (req) => requests.push(req.url()));

  await page.goto('/admin');
  await page.waitForLoadState('networkidle');

  expect(matching(requests, ALL_ANALYTIC_HOSTS)).toHaveLength(0);
  await expect(banner(page)).toBeHidden();
});
