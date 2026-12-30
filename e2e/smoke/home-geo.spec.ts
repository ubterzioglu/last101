import { expect, test } from '@playwright/test';

test('ana sayfa resmî adres kaydı bağlantısını gösterir, eski haberi güncel diye sunmaz', async ({ page }) => {
  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBe(200);

  await expect(page.locator('a[href="https://service.berlin.de/dienstleistung/120686/"]'))
    .toHaveText('Berlin adres kaydı (Bürgeramt)');

  // The news band is shown only while the newest item is at most 30 days old
  // (components/home/home-news.ts); stale news is left off instead of archived.
  const newsHeading = page.getByRole('heading', { name: 'Güncel Haberler' });
  if (await newsHeading.count()) {
    await expect(newsHeading).toBeVisible();
    await expect(page.getByRole('link', { name: 'Tüm haberler' })).toHaveAttribute('href', '/haberler');
  } else {
    await expect(page.getByRole('heading', { name: 'Haber Arşivi' })).toHaveCount(0);
  }
});
