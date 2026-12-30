# Admin UI Kiti

/admin panelinin ortak bileşenleri. Hepsi açık temadadır (bg-page, bg-white, border-line, brand-*). Yeni admin ekranlarında koyu tema sınıfı (bg-black, white/NN, backdrop-blur, google-*) kullanılmaz.

## Hangi durumda hangisi

| İhtiyaç | Bileşen |
|---|---|
| Sayfa başlığı | `AdminPageHeader` |
| Özet sayı kartı (bağlantılı veya düz) | `AdminStatCard` (`href` isteğe bağlı) |
| Form alanı (etiket + girdi) | `AdminField` (tek kontrol alır, `htmlFor` ve `aria-describedby` ekler; önizleme `after` ile), ortak girdi sınıfı `ADMIN_CONTROL_CLASS` |
| Liste / tablo | `AdminTable`, `AdminThead`, `AdminTh`, `AdminTr`, `AdminTd` |
| Sayfalama ("41-60 / 312 kayıt") | `AdminPagination` |
| Arama ve filtre satırı | `AdminFilterBar` |
| Durum rozeti | `AdminStatusBadge` (`statusTone` ile ton eşlemesi) |
| Boş liste (yalnızca yükleme bittikten sonra) | `AdminEmptyState` |
| Hata, uyarı, bilgi kutusu | `AdminNotice` (`tone`: error, warning, success, info) |
| Onay penceresi, yazarak onay, metin girişi | `useConfirm()` (`confirm`, `prompt`; `typedConfirmation: 'SIFIRLA'`) |
| İşlem sonucu bildirimi, "Geri al" | `useAdminToast()` |
| Serbest modal | `AdminModal` |
| Sekmeler | `AdminTabs` + `AdminTabPanel` (aynı `idBase`; ok tuşları, Home/End) |
| Butonlar | `components/ui/Button` (ayrı admin butonu yok) |

## Veri ve oturum

- Oturum: HttpOnly `a101_admin` çerezi (8 saat). Giriş yalnızca `/admin` sayfasında; `AdminLayoutShell` kapıyı bir kez çalıştırır, sayfalar ayrıca kontrol etmez.
- İstekler: `adminFetch` (`@/lib/admin/adminFetch`). 401 gelirse giriş sayfasına `next` ile döner, 429 için Türkçe bekleme süresi, İngilizce API hataları Türkçeye çevrilir.
- Listeler: `useAdminResource` (arama anahtarları 300 ms gecikmeli, eski istek iptal edilir, `loaded` ile boş durum).
- İşlemler: `useAdminMutation` (satır bazında meşgul durumu, başarı ve hata bildirimi).
- Bekleyen iş sayıları: `useAdminSummary()` (`/api/admin/summary`, 60 sn ve pencereye dönünce yenilenir); sayıyı değiştiren işlemden sonra `refresh()` çağrılır.
- Kaydedilmemiş form: `useUnsavedFlag(key, dirty)`; sekme değiştirmeden önce `useUnsavedChanges().confirmLeave()`.
- Tarih: `formatDateTime`, `formatDate`, `formatRelative`, `formatDuration` (`@/lib/admin/format`).

## Butonlar

`Button` varyantları: birincil eylem `primary`, yan eylem `secondary` veya `outline`, sessiz eylem `ghost`. Tehlikeli eylemler (silme, sıfırlama, reddetme) için `variant="danger"`, onaylama için `variant="success"` kullanılır. Dokunma hedefi en az 44px olmalıdır.

## Örnekler

```tsx
<AdminFilterBar title="Filtreler">
  <input className={ADMIN_CONTROL_CLASS} placeholder="Ara" />
</AdminFilterBar>

<AdminTable caption="Üye listesi">
  <AdminThead>
    <AdminTr><AdminTh>Ad</AdminTh><AdminTh>Durum</AdminTh></AdminTr>
  </AdminThead>
  <tbody>
    <AdminTr>
      <AdminTd>Ayşe</AdminTd>
      <AdminTd><AdminStatusBadge status="pending" label="Bekliyor" /></AdminTd>
    </AdminTr>
  </tbody>
</AdminTable>

const { confirm } = useConfirm();
if (await confirm({ title: 'Kayıt silinsin mi?', message: 'Bu işlem geri alınamaz.', confirmLabel: 'Sil', tone: 'danger' })) {
  await run(id, () => adminFetch(url, { method: 'DELETE' }), { success: 'Kayıt silindi.' });
}
```

`AdminModal` Escape ile kapanır, odağı içeride tutur ve kapanınca odağı tetikleyiciye geri verir. Açık değilken hiçbir şey çizmez.

## Dönüşüm tablosu (özet)

| Eski | Yeni |
|---|---|
| `bg-black text-white` | `bg-page text-ink` |
| `bg-white/[0.03..0.08]` + `border-white/10` | `bg-white border border-line` (kart) veya `bg-band` (panel, filtre) |
| `text-white/45..72` | `text-muted` |
| `google-blue` | `brand-700` (zemin, link), `brand-600` (vurgu) |
| `google-red/green/yellow/orange` | `TONE_STYLES.red/green/yellow/orange` (`@/components/site/tones`) |
| `rounded-2xl` / `rounded-xl` | `rounded-card` / `rounded-btn` |
| `backdrop-blur`, `bg-gradient-*`, `blur-3xl`, glow, `hover:-translate-y` | kaldır |
| özel focus ring, `ring-offset-black` | kaldır (genel brand outline yeterli) |
| hata / başarı / uyarı kutusu | `TONE_STYLES.red` / `green` / `yellow` (tint, border, text) |
