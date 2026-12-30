import { Bullets, Code, GuideLink, GuideSections, Note, Paragraph, TermList, type GuideEntry } from './guideParts';

/** "Uygulama" kılavuzu: kullanıcıların siteyi nasıl deneyimlediği (statik, sunucuda çizilir). */
const ENTRIES: readonly GuideEntry[] = [
  {
    key: 'site',
    title: 'Sitenin bölümleri',
    summary: 'Herkese açık sayfalar, araçlar, topluluk, blog',
    tone: 'blue',
    body: (
      <>
        <Paragraph>
          almanya101, Almanya&apos;ya taşınmak isteyen veya orada yaşayan Türkler için hazırlanmış bir rehber sitesidir.
          Kullanıcı açısından dört alan vardır:
        </Paragraph>
        <TermList
          items={[
            { term: 'İçerik sayfaları', detail: 'Ana sayfa, haberler, blog, rehberler ve hizmet rehberi. Herkese açıktır.' },
            { term: 'İnteraktif araçlar', detail: 'Maaş hesaplama, vize, banka ve sigorta seçimi, planlama anketleri. Üye girişi ister (aşağıya bak).' },
            { term: 'DevUser topluluğu', detail: 'Developer topluluğu sayfaları. Üye girişi ve onaylı developer profili gerekir.' },
            { term: 'Blog yazar paneli', detail: 'Blog yazarlarının kendi yazılarını yönettiği, üyelikten bağımsız panel.' },
          ]}
        />
      </>
    ),
  },
  {
    key: 'uye-giris',
    title: 'Üye girişi ve araçlar',
    summary: 'Giriş akışı ve araçlara erişim',
    tone: 'blue',
    href: '/giris',
    hrefLabel: 'Üye giriş ekranını aç',
    body: (
      <>
        <Paragraph>
          Hesaplayıcılar (maaş hesaplama gibi) giriş yapmamış ziyaretçiye yalnızca tanıtım bölümünü gösterir; aracı
          kullanmak için <Code>/giris</Code> ekranından giriş yapılır. Soru-cevap araçlarında ilk birkaç soru girişsiz
          görülebilir, devamı için giriş istenir. Giriş sonrası kullanıcı kaldığı araca döner.
        </Paragraph>
        <Bullets>
          <li>Kayıt ve giriş e-posta ile veya Google hesabıyla yapılır. E-posta ile kayıtta doğrulama bağlantısı gönderilir.</li>
          <li>
            Araçların tamamı <GuideLink href="/almanya-araclari">/almanya-araclari</GuideLink> sayfasında kategoriye göre
            listelenir.
          </li>
          <li>
            Yeni kayıt olan herkes <GuideLink href="/admin/uyeler">Üyeler</GuideLink> bölümünde görünür; developer profili
            olmayan üyeler de dahil.
          </li>
        </Bullets>
      </>
    ),
  },
  {
    key: 'blog-yazari',
    title: 'Blog yazarı akışı',
    summary: 'Yazar girişi, profil, yazı ve yayın',
    tone: 'green',
    href: '/admin/yazi-dizisi',
    hrefLabel: 'Blog yönetimine git',
    body: (
      <>
        <Paragraph>
          Blog yazarları site üyeliğinden bağımsızdır: her yazarın admin tarafından belirlenen kendi şifresi vardır. Yazar
          oturumu da 8 saat geçerli, HttpOnly bir çerezle tutulur.
        </Paragraph>
        <Bullets>
          <li>
            Yazar <Code>/authors/&lt;slug&gt;</Code> adresinden giriş yapar ve <Code>/authors/&lt;slug&gt;/panel</Code>{' '}
            paneline geçer.
          </li>
          <li>Panelde profil adını, kısa bio&apos;yu ve profil görselini düzenler.</li>
          <li>Başlık, özet, kapak görseli, okuma süresi ve Markdown metinle yazı yazar; önizleme yazarken güncellenir.</li>
          <li>
            Yazıyı taslak bırakır veya yayınlar. Yayındaki yazı <GuideLink href="/blog">/blog</GuideLink> ve yazarın
            profilinde (<Code>/blog/yazar/&lt;slug&gt;</Code>) görünür.
          </li>
        </Bullets>
        <Note tone="warning">
          Görseller JPEG, PNG, WebP, AVIF veya GIF olmalı ve en fazla 5 MB olabilir; dosya türü içeriğinden kontrol
          edilir. Yazar şifresini unutursa yeni şifreyi admin belirler.
        </Note>
      </>
    ),
  },
  {
    key: 'devuser',
    title: 'DevUser topluluğu',
    summary: 'Profil, onay ve topluluk sayfaları',
    tone: 'yellow',
    href: '/admin/uyeler?tab=devuser',
    hrefLabel: 'DevUser onaylarına git',
    body: (
      <>
        <Paragraph>
          Developer topluluğunun alanı <Code>/devuser/&lt;sayfa&gt;</Code> adreslerindedir. Kullanıcı önce üye olarak giriş
          yapar, sonra detaylı bir developer profili oluşturur. Profil admin onayından geçince topluluk sayfaları açılır.
        </Paragraph>
        <TermList
          items={[
            { term: 'Anket ve profil', detail: 'Beceriler, ilgi alanları ve iş arama durumu (survey, profile-edit).' },
            { term: 'Liste ve özet', detail: 'Onaylı üyeler birbirini görebilir (list, summary).' },
            { term: 'Haberler ve gelişmeler', detail: 'Topluluk duyuruları (news, gelismeler).' },
            { term: 'Başvurular', detail: 'Tanıtım, CV optimizasyonu ve founder etkinliği başvuruları; admin tarafında Etkinlikler bölümüne düşer.' },
          ]}
        />
        <Note>
          DevUser profillerini <GuideLink href="/admin/uyeler?tab=devuser">Üyeler &gt; DevUser</GuideLink> sekmesinden
          onaylar veya reddedersin.
        </Note>
      </>
    ),
  },
];

export function AppGuide() {
  return <GuideSections entries={ENTRIES} tocLabel="Uygulama kılavuzu içindekiler" />;
}
