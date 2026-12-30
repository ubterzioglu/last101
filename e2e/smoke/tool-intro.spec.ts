import { expect, test } from '@playwright/test';

/**
 * Araç URL'leri indekslenebilir: anonim ziyaretçi aynı adreste 200 ile
 * sunucudan render edilen tanıtım içeriğini görür.
 *
 * - Hesaplayıcılar (giriş gerekir): tanıtım ve `/giris?next=<route>` bağlantısı.
 * - Soru-cevap araçları: ilk 3 soru girişsiz açıktır; 4. adımda (veya sonuç
 *   daha önce gelirse sonuçta) satır içi giriş paneli çıkar.
 *
 * Listeler lib/tools/registry.ts ile senkron tutulmalı (access: 'login' /
 * 'after-3'); tests/tool-registry.test.ts aynı listeleri doğrular.
 */
const LOGIN_TOOLS = [
  '/maas-hesaplama',
  '/stepstone-karsilastirma',
  '/vatandaslik-testi',
  '/para-transferi',
] as const;

const SOFT_GATED_TOOLS = [
  '/banka-secim',
  '/sigorta-secim',
  '/vize-secim',
  '/almanya-maas-beklentisi',
  '/almanya-yasam-tarzi-uyumu',
  '/almanya-yolunu-sec',
  '/almanyada-is-bulma-olasiligi',
  '/almanyaya-hazir-misin',
  '/hangi-sehir-sana-uygun',
  '/ilk-90-gun-planlayici',
  '/kariyer-ve-egitim-rotasi',
  '/once-hangi-sorunu-cozmelisin',
  '/topluluk-ve-danismanlik',
] as const;

for (const route of LOGIN_TOOLS) {
  test(`anonim istek ${route} için 200 ile tanıtım ve giriş bağlantısı döner`, async ({ page }) => {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });

    expect(response, `${route} yanıt vermedi`).not.toBeNull();
    expect(response!.status(), `${route} durum kodu`).toBe(200);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator(`a[href="/giris?next=${route}"]`).first()).toBeVisible();
  });
}

for (const route of SOFT_GATED_TOOLS) {
  test(`anonim ziyaretçi ${route} aracında 3 soru yanıtlar, sonra giriş paneli görür`, async ({ page }) => {
    const response = await page.goto(route);

    expect(response!.status(), `${route} durum kodu`).toBe(200);
    await expect(page.locator('main h1')).toBeVisible();

    const card = page.locator('[data-pw="tool-question-card"]');
    const gate = page.locator('[data-pw="tool-gate"]');
    await expect(card).toBeVisible();

    for (let answered = 0; answered < 3; answered += 1) {
      if (await gate.isVisible()) break;
      await card.locator('button[aria-pressed]').first().click();
    }

    await expect(gate).toBeVisible();
    await expect(gate.getByRole('heading', { name: 'Sonucunu görmek için ücretsiz giriş yap' })).toBeFocused();
    await expect(gate.locator(`a[href="/giris?mod=kayit&next=${route}"]`)).toBeVisible();
    await expect(gate.locator(`a[href="/giris?next=${route}"]`)).toBeVisible();

    // Yanıtlar sekmede kalır: yenilemeden sonra panel yine görünür.
    await page.reload();
    await expect(gate).toBeVisible();
  });
}

test('üye alanı girişi /software-hub panoya yönlenir', async ({ page }) => {
  await page.goto('/software-hub');

  await expect(page).toHaveURL(/\/devuser\//);
});
