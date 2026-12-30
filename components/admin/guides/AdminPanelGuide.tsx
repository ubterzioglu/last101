import { Bullets, Code, GuideLink, GuideSections, Note, Paragraph, TermList, type GuideEntry } from './guideParts';

/** "Admin paneli" kılavuzu: her bölümün ne yaptığı ve hangi işlemlerin bulunduğu (statik, sunucuda çizilir). */
const ENTRIES: readonly GuideEntry[] = [
  {
    key: 'giris',
    title: 'Giriş, oturum ve menü',
    summary: 'Tek giriş, 8 saatlik oturum, menü grupları',
    tone: 'blue',
    href: '/admin',
    hrefLabel: 'Genel Bakış',
    body: (
      <>
        <Paragraph>
          Admin paneline yalnızca <Code>/admin</Code> adresindeki giriş ekranından girilir. Giriş başarılı olunca
          tarayıcıya <strong>8 saat geçerli</strong>, JavaScript ile okunamayan (HttpOnly) bir oturum çerezi yazılır. Alt
          sayfalar tekrar şifre sormaz; sekmeyi kapatıp açsan da oturum süresi dolana veya çıkış yapana kadar devam eder.
          Şifre değiştirilirse açık oturumlar da geçersiz olur.
        </Paragraph>
        <Bullets>
          <li>
            Oturum dolduğunda &quot;Oturumun sona erdi, lütfen tekrar giriş yap.&quot; mesajıyla giriş ekranına
            dönersin; giriş yaptıktan sonra kaldığın sayfa açılır.
          </li>
          <li>
            Aynı ağdan 15 dakika içinde 12 hatalı deneme olursa giriş 30 dakika kilitlenir. Ekranda ne kadar beklemen
            gerektiği yazar.
          </li>
          <li>
            Sol menü dört gruptan oluşur: <strong>İçerik</strong> (Haberler, Blog / Köşe Yazıları),{' '}
            <strong>Topluluk</strong> (Üyeler, Etkinlikler), <strong>Dizinler</strong> (Hizmet Rehberi, İşe Alım
            Ajansları) ve <strong>Sistem</strong> (Güvenlik Notları, Araç Kataloğu, Kılavuz). Telefonda menü üst
            çubuktaki düğmeyle açılır; çubukta bulunduğun bölümün adı yazar.
          </li>
          <li>
            Menüdeki kırmızı sayılar bekleyen işleri gösterir. Sayılar her dakika ve pencereye geri döndüğünde
            yenilenir.
          </li>
          <li>
            <strong>Genel Bakış</strong> sayfası bekleyen işleri önem sırasına göre listeler (kritik güvenlik notları,
            hata veren haber kaynakları, onay bekleyen haberler...) ve her satırdan ilgili filtreli listeye gider.{' '}
            <strong>Son işlemler</strong> listesi panelde yapılan her değişikliği kimin, ne zaman yaptığıyla gösterir.
          </li>
        </Bullets>
        <Note>
          Silme, reddetme, yayından kaldırma ve tarama çalıştırma gibi işlemler onay penceresi açar. Toplu silme
          işlemlerinde onay için belirtilen kelimeyi yazman gerekir. Geri alınabilen işlemlerden sonra çıkan bildirimde
          &quot;Geri al&quot; düğmesi bulunur.
        </Note>
      </>
    ),
  },
  {
    key: 'haberler',
    title: 'Haberler',
    summary: 'İçerik: kuyruk, editör, kaynaklar, pipeline',
    tone: 'yellow',
    href: '/admin/haberler',
    hrefLabel: 'Haberlere git',
    body: (
      <>
        <Paragraph>
          Haber sayfasının editoryal merkezi. Pipeline RSS kaynaklarından aday haberleri çeker; hiçbir aday otomatik
          yayınlanmaz, son kararı sen verirsin.
        </Paragraph>
        <TermList
          items={[
            { term: 'Kuyruk', detail: 'İnceleme bekleyen ve diğer durumdaki haberler. Durum filtresi adres çubuğunda kalır, link olarak paylaşılabilir.' },
            {
              term: 'Editör',
              detail:
                'Yeni haber yazma veya mevcut haberi düzenleme. Mevcut haberde "Kaydet" durumu değiştirmez; yayın için "Yayınla", kaldırmak için "Yayından kaldır" kullanılır.',
            },
            { term: 'Kaynaklar', detail: 'RSS kaynaklarını ekle, test et, öncelik ve çekim limitini ayarla. Hata veren kaynaklar işaretlenir.' },
            { term: 'Pipeline', detail: 'Pipeline çalışmalarının geçmişi; başarısız çalışmalar vurgulanır, süre ve günlük ayrıntısı açılabilir.' },
            { term: 'Ayarlar', detail: 'Pipeline aç/kapat, yapay zeka taslağı, saklama süreleri ve anahtar kelimeler.' },
            { term: 'Kılavuz', detail: 'Haber akışının adım adım anlatımı ve sorun giderme.' },
          ]}
        />
        <Note>Editörde kaydedilmemiş değişiklik varken sekme veya sayfa değiştirirsen panel önce onay ister.</Note>
      </>
    ),
  },
  {
    key: 'blog',
    title: 'Blog / Köşe Yazıları',
    summary: 'İçerik: yazarlar ve yazılar',
    tone: 'blue',
    href: '/admin/yazi-dizisi',
    hrefLabel: 'Blog yönetimine git',
    body: (
      <>
        <Paragraph>
          Çok yazarlı blog sistemi. Yazılar <Code>/blog</Code> altında yayınlanır. Her yazarın profil sayfası{' '}
          <Code>/blog/yazar/&lt;slug&gt;</Code>, giriş ekranı <Code>/authors/&lt;slug&gt;</Code> ve paneli{' '}
          <Code>/authors/&lt;slug&gt;/panel</Code> adresindedir.
        </Paragraph>
        <TermList
          items={[
            { term: 'Yazarlar', detail: 'Profili gör, yazar girişi linki, düzenle, pasifleştir (onay ister), şifre değiştir ve sil.' },
            { term: 'Yeni Yazar', detail: 'Ad, slug (addan üretilir), profil görseli, kısa bio, profil metni, sıra ve en az 10 karakterlik yazar şifresi.' },
            { term: 'Yazılar', detail: 'Tüm yazarların yazıları; duruma, yazara ve başlığa göre filtrelenir. Yayınlama ve taslağa alma onay ister.' },
          ]}
        />
        <Note>
          Yazar şifresini admin göremez, yalnızca yenisini belirleyebilir. Ayrı blog şifresiyle (eski köşe yönetici
          şifresi) giriş yapan kişi panelde yalnızca bu bölümü görür.
        </Note>
      </>
    ),
  },
  {
    key: 'uyeler',
    title: 'Üyeler',
    summary: 'Topluluk: kayıtlar ve DevUser onayları',
    tone: 'blue',
    href: '/admin/uyeler',
    hrefLabel: 'Üyelere git',
    body: (
      <>
        <Paragraph>Siteye kayıt olan herkes ve developer topluluğu profilleri iki sekmede listelenir.</Paragraph>
        <TermList
          items={[
            { term: 'Üyeler', detail: 'Supabase hesabı olan herkes: e-posta, kayıt ve son giriş tarihi, sağlayıcı, e-posta doğrulaması, DevUser profili olup olmadığı.' },
            {
              term: 'DevUser',
              detail: 'Developer profili oluşturanlar. Bekleyen profilleri buradan onaylar, reddeder veya silersin; onaysız profiller topluluk sayfalarını göremez.',
            },
          ]}
        />
        <Bullets>
          <li>Arama ve durum filtresi sunucuda çalışır; liste sayfalıdır ve toplam kayıt sayısı görünür.</li>
          <li>&quot;CSV indir&quot; o anki filtreyle eşleşen kayıtları indirir.</li>
        </Bullets>
      </>
    ),
  },
  {
    key: 'etkinlikler',
    title: 'Etkinlikler',
    summary: 'Topluluk: başvurular, tartışma, founder etkinliği, arşiv',
    tone: 'green',
    href: '/admin/software-hub',
    hrefLabel: 'Etkinliklere git',
    body: (
      <>
        <Paragraph>Topluluk etkinliklerinin başvuru ve moderasyon ekranları. Aktif bölümler menüde de kısayol olarak görünür.</Paragraph>
        <TermList
          items={[
            { term: 'Tanıtım Başvuruları', detail: 'Kendini veya ürününü tanıtmak isteyen üyelerin başvurularını onayla veya reddet.' },
            { term: 'CV Optimizasyonu', detail: 'CV ve LinkedIn inceleme başvuruları.' },
            { term: 'Tartışma', detail: 'Topluluk geri bildirimlerini onayla, reddet veya sil.' },
            {
              term: 'Founder Başvuruları',
              detail: 'Founder etkinliği başvuruları. Onaylanan başvuru için kişiye özel, imzalı anket linki kopyalanır; imzasız link çalışmaz.',
            },
            { term: 'Founder Etkinlik Anketi', detail: 'Zaman dilimleri ve gelen oylar.' },
          ]}
        />
        <Note tone="warning">
          Tavla turnuvası, Vibecoding hackathonu, klavye yarışması ve toplantı anketi geçmiş etkinliklerdir; &quot;Arşiv&quot;
          altında salt okunur durur. Toplantı anketi kayıtlarını temizlemek için onay penceresine <Code>SIFIRLA</Code>{' '}
          yazman gerekir; bu işlem geri alınamaz.
        </Note>
      </>
    ),
  },
  {
    key: 'hizmet-rehberi',
    title: 'Hizmet Rehberi',
    summary: 'Dizinler: kullanıcı önerileri ve otomatik tarama',
    tone: 'red',
    href: '/admin/hizmet-rehberi',
    hrefLabel: 'Hizmet rehberine git',
    body: (
      <>
        <TermList
          items={[
            {
              term: 'Kullanıcı Önerileri',
              detail:
                'Kullanıcıların önerdiği doktor, avukat, nakliyat gibi uzmanlar. "Onayla ve rehbere ekle" kaydı rehbere ekler; reddetme ve silme onay ister. Her öneriye admin notu yazılabilir.',
            },
            {
              term: 'Otomatik Tarama',
              detail:
                'Service Finder: meslek ve şehir için tarama işi oluştur, çalıştır, bulunan adayları onayla veya reddet. Tarama ücretli dış istekler yapar; onay penceresi harcanan tutarı ve limitleri gösterir.',
            },
          ]}
        />
        <Note>Onaylanan öneriler ve adaylar sitedeki hizmet rehberine hemen yansır.</Note>
      </>
    ),
  },
  {
    key: 'ajanslar',
    title: 'İşe Alım Ajansları',
    summary: 'Dizinler: ajans listesi ve kırık link bildirimleri',
    tone: 'orange',
    href: '/admin/recruitment-agencies',
    hrefLabel: 'Ajanslara git',
    body: (
      <TermList
        items={[
          { term: 'Ajanslar', detail: 'Sitede listelenen ajanslar ve kariyer platformları. Ekle, düzenle (form açılır ve ilk alana odaklanır) veya sil. Durumu Pasif olan ajans sitede gösterilmez.' },
          {
            term: 'Bildirimler',
            detail:
              'Kullanıcıların bildirdiği kırık linkler. "Çözüldü" ile kapat, gerekirse yeniden aç; "Ajansı düzenle" ilgili ajansı formda açar. Sekmedeki sayı yalnızca açık bildirimleri sayar.',
          },
        ]}
      />
    ),
  },
  {
    key: 'guvenlik',
    title: 'Güvenlik Notları',
    summary: 'Sistem: güvenlik bulguları ve takibi',
    tone: 'red',
    href: '/admin/guvenlik-notlari',
    hrefLabel: 'Güvenlik notlarına git',
    body: (
      <Paragraph>
        Kod incelemesinde veya işletimde fark edilen güvenlik konularını not olarak tut: önem (düşük, orta, yüksek,
        kritik), kategori ve ilgili dosya ile. Notları &quot;Üzerinde çalışılıyor&quot;, &quot;Çözüldü&quot; veya &quot;Yapılmayacak&quot;
        olarak işaretlersin; çözerken bir çözüm notu istenir. Açık ve kritik notlar menüde ve Genel Bakış&apos;ta görünür.
      </Paragraph>
    ),
  },
  {
    key: 'araclar',
    title: 'Araç Kataloğu',
    summary: 'Sistem: interaktif araçlar ve soru sayıları',
    tone: 'blue',
    href: '/admin/araclar',
    hrefLabel: 'Araç kataloğuna git',
    body: (
      <Paragraph>
        Sitedeki interaktif araçların kategori, açıklama ve gerçek soru sayısıyla listesi. Katalogdaki gösterim değeri
        anketle uyuşmuyorsa satırda işaretlenir. Bu sayfa salt okunurdur.
      </Paragraph>
    ),
  },
  {
    key: 'kilavuz',
    title: 'Kılavuz',
    summary: 'Sistem: bu sayfa',
    tone: 'green',
    body: (
      <Paragraph>
        Bu kılavuzun iki sekmesi var: <strong>Admin paneli</strong> panel bölümlerini, <strong>Uygulama</strong> ise
        kullanıcıların siteyi nasıl kullandığını anlatır. Haber akışının ayrıntılı kılavuzu{' '}
        <GuideLink href="/admin/haberler-rehberi">haber kılavuzunda</GuideLink> bulunur.
      </Paragraph>
    ),
  },
];

export function AdminPanelGuide() {
  return <GuideSections entries={ENTRIES} tocLabel="Admin paneli kılavuzu içindekiler" />;
}
