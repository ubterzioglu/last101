import type { DataReview } from '@/lib/data-review';
import { Profile, Bank, Question } from './types';

/**
 * Bank notes (`note`) were checked against each bank's own price pages on the date below;
 * the per-bank source is in the comment above its weights. The visible line lists the
 * sources that are not price pages.
 */
export const BANK_DATA_REVIEW: DataReview = {
  reviewedAt: '2027-01-02',
  sources: [
    { label: 'BaFin: Basiskonto', url: 'https://www.bafin.de/DE/Verbraucher/Bank/Produkte/Basiskonto/basiskonto_node.html' },
    { label: 'DSGV: Sparkassen in Zahlen 2025', url: 'https://finanzbericht.dsgv.de/downloads/SFG_in_Zahlen_2025.pdf' },
    { label: 'BVR: Genossenschaftsbanken 2025', url: 'https://www.bvr.de/Press/Press_releases/Cooperative_banks_generate_a_profit_of_Euro9_5_billion_in_2025' },
    { label: 'BaFin: C24 Bank önlemi (Aralık 2026)', url: 'https://www.bafin.de/SharedDocs/Veroeffentlichungen/DE/Massnahmen/60b_KWG_84_WpIG_und_57_GwG/meldung_2026_12_07_c24_bank_gmbh.html' },
  ],
};

export const PROFILES: Record<string, Profile> = {
  DIGITAL: { key: 'DIGITAL', title: 'Dijital (app-first)' },
  DIRECT: { key: 'DIRECT', title: 'Direkt/Online (şubesiz ama klasik)' },
  LOCAL: { key: 'LOCAL', title: 'Yerel/Klasik (şube + danışman)' },
  EXPAT: { key: 'EXPAT', title: 'Expat/Dil-dostu' },
  INVEST: { key: 'INVEST', title: 'Borsa/ETF odaklı' },
  CRYPTO: { key: 'CRYPTO', title: 'Kripto odaklı' },
  LOW_COST: { key: 'LOW_COST', title: 'Masraf hassasiyeti' },
  BRANCH: { key: 'BRANCH', title: 'Şube ihtiyacı' },
};

export const BANKS: Bank[] = [
  {
    id: 'n26',
    name: 'N26',
    type: 'Mobil banka',
    // Kontrol 2027-01-02: n26.com/en-de/plans; Eylül 2026'dan beri işlem başı 0,90 € (Handelsblatt 03.07.2026), Sparplan ücretsiz
    weights: { DIGITAL: 5, DIRECT: 2, EXPAT: 4, INVEST: 4, CRYPTO: 4, LOW_COST: 3, BRANCH: -4, LOCAL: -3 },
    note: 'Standard hesap ücretsiz. Eylül 2026’dan beri hisse ve ETF işlemi 0,90 €, Sparplan’lar işlem ücretsiz. Hesap açılışı ve destek İngilizce; Almanya’da ikamet ve geçerli kimlik yeterli, ek adres belgesi istenebilir.',
  },
  {
    id: 'revolut',
    name: 'Revolut',
    type: 'Fintech (Litvanya lisanslı banka)',
    // Kontrol 2027-01-02: DE IBAN Ekim 2024 (basın bülteni 02.10.2024); revolut.com/de-DE fiyatlar ve mevduat güvencesi (Litvanya)
    weights: { DIGITAL: 5, EXPAT: 4, CRYPTO: 4, INVEST: 2, LOW_COST: 2, DIRECT: 3, BRANCH: -5, LOCAL: -4 },
    note: 'Ekim 2024’ten beri Almanya’da DE IBAN veriyor; hesap Litvanya lisanslı Revolut Bank’ın Alman şubesinde, vadesiz hesap mevduatı Litvanya güvencesinde (100.000 €’ya kadar). 38 para birimi ve 280’den fazla kripto tek uygulamada; Standard plan ücretsiz.',
  },
  {
    id: 'ing',
    name: 'ING',
    type: 'Direkt banka',
    // Kontrol 2027-01-02: ing.de/girokonto/konditionen (Stand 01.06.2026), ing.de/wertpapiere/etf/sparplan
    weights: { DIRECT: 5, INVEST: 4, LOW_COST: 2, DIGITAL: 2, EXPAT: 1, BRANCH: -3, LOCAL: -2, CRYPTO: 0 },
    note: 'Aylık en az 1.000 € gelen ödeme varsa veya 28 yaşından küçüksen Girokonto ücretsiz, aksi halde aylık 4,90 €. 1.200’den fazla ETF için 1 €’dan başlayan Sparplan, işlem ücreti yok. Euro dışı para biriminde kartla ödeme ve nakit çekme %2,2.',
  },
  {
    id: 'dkb',
    name: 'DKB',
    type: 'Direkt banka',
    // Kontrol 2027-01-02: dkb.de/privatkunden/girokonto, /aktivstatus, /investieren/depot; uygulama İngilizce dil seçeneği sunuyor
    weights: { DIRECT: 4, INVEST: 4, LOW_COST: 3, DIGITAL: 2, EXPAT: 1, BRANCH: -3, LOCAL: -2, CRYPTO: 0 },
    note: 'Aylık en az 700 € gelen ödemeyle veya 28 yaşından küçüksen Girokonto ücretsiz, aksi halde aylık 4,50 €. Aktivstatus ile Visa Debit kartla yabancı para biriminde ödeme ve nakit çekme ücretsiz (ATM işletmecisi ayrıca ücret alabilir); Aktivstatus yoksa %2,2. Uygulamada İngilizce dil seçeneği var.',
  },
  {
    id: 'sparkasse',
    name: 'Sparkasse',
    type: 'Yerel banka (şubeli)',
    // Kontrol 2027-01-02: DSGV 'Sparkassen-Finanzgruppe in Zahlen 2025'; Deka kripto bülteni 19.10.2026, katılımcı listesi 15.12.2026 (61 Sparkasse)
    weights: { LOCAL: 5, BRANCH: 5, INVEST: 2, DIGITAL: 1, DIRECT: 1, LOW_COST: -2, EXPAT: 0, CRYPTO: 1 },
    note: 'Almanya’nın en yoğun şube ağı: 339 Sparkasse, self servis noktaları dahil yaklaşık 10.500 şube ve 19.600 ATM. Ekim 2026’dan beri bazı Sparkasse’lerde uygulamadan kripto alım-satımı var (Aralık 2026’da 61 Sparkasse); kendi Sparkasse’nin katılıp katılmadığını kontrol et.',
  },
  {
    id: 'volksbank',
    name: 'Volksbank / Raiffeisenbank',
    type: 'Yerel banka (şubeli)',
    // Kontrol 2027-01-02: BVR 'Entwicklung der Genossenschaftsbanken Ende 2025' (646 banka, 6.813 banka şubesi)
    weights: { LOCAL: 5, BRANCH: 5, INVEST: 2, DIGITAL: 1, DIRECT: 1, LOW_COST: -2, EXPAT: 0, CRYPTO: 0 },
    note: 'Kooperatif yapı: 646 bağımsız banka ve yaklaşık 6.800 şubeyle Sparkasse’den sonra en geniş ikinci şube ağı. Her banka bağımsız olduğu için ücretler ve ürünler bölgeye göre değişir.',
  },
  {
    id: 'commerzbank',
    name: 'Commerzbank',
    type: 'Geleneksel banka',
    // Kontrol 2027-01-02: 1.5.2025'ten beri gelire bağlı ücretsiz hesap yok; GiroKonto 4,90 €, StartKonto 18-27 yaş; uygulama DE/EN (App Store)
    weights: { LOCAL: 3, BRANCH: 3, DIRECT: 2, INVEST: 3, DIGITAL: 1, LOW_COST: -2, EXPAT: 1, CRYPTO: 0 },
    note: 'Mayıs 2025’ten beri gelire bağlı ücretsiz hesap yok: dijital GiroKonto aylık 4,90 € (bankada 50.000 € üzeri varlıkla ücretsiz), 18 ile 27 yaş arası için StartKonto ücretsiz. Uygulama Almanca ve İngilizce.',
  },
  {
    id: 'deutschebank',
    name: 'Deutsche Bank',
    type: 'Geleneksel banka',
    // Kontrol 2027-01-02: deutsche-bank.de konten-im-vergleich (30.12.2026), İngilizce hizmet sayfası (10.12.2026)
    weights: { LOCAL: 3, BRANCH: 2, DIRECT: 1, INVEST: 3, DIGITAL: 1, LOW_COST: -2, EXPAT: 2, CRYPTO: 0 },
    note: 'AktivKonto aylık 6,90 €, BestKonto 13,90 €; yetişkinler için ücretsiz hesap yok (öğrenci, çırak ve 30 yaşına kadar üniversite öğrencileri için Das Junge Konto ücretsiz). Online bankacılık ve uygulama İngilizce, hafta içi İngilizce telefon hattı var.',
  },
  {
    id: 'traderepublic',
    name: 'Trade Republic',
    type: 'Yatırım + banka (ECB lisanslı)',
    // Kontrol 2027-01-02: ECB lisansı Aralık 2023, Girokonto Mayıs 2024 (basın bülteni 28.05.2024); ECB mevduat faizi 23.12.2026'dan beri %2,75 (ecb.europa.eu)
    weights: { INVEST: 6, LOW_COST: 3, DIGITAL: 3, CRYPTO: 3, DIRECT: 3, EXPAT: 1, BRANCH: -6, LOCAL: -4 },
    note: 'Aralık 2023’ten beri ECB lisanslı Alman bankası; Girokonto ve ücretsiz Visa kart. İşlem başı 1 €, hisse, ETF ve kripto Sparplan’ları ücretsiz; nakit ECB mevduat faizini kazanıyor (Aralık 2026’dan beri %2,75).',
  },
  {
    id: 'c24',
    name: 'C24 Bank',
    type: 'Direkt banka (app ağırlıklı)',
    // Kontrol 2027-01-02: c24.de/preise; BaFin önlemleri 24.11.2025 ve 07.12.2026 (özel temsilci, ek sermaye)
    weights: { DIGITAL: 4, DIRECT: 4, LOW_COST: 4, EXPAT: 0, INVEST: 0, CRYPTO: 0, BRANCH: -4, LOCAL: -3 },
    note: 'CHECK24 grubuna ait. C24 Smart hesap koşulsuz ücretsiz; Mastercard ile euro ve yabancı para biriminde ödeme ücretsiz, ayda 4 ücretsiz nakit çekme. Mevduat yasal güvence kapsamında (100.000 €’ya kadar); BaFin kara para önleme eksiklikleri nedeniyle 2025’te özel temsilci atadı ve Aralık 2026’da önlemleri genişletti.',
  },
  {
    id: 'comdirect',
    name: 'comdirect',
    type: 'Direkt banka (Commerzbank markası)',
    // Kontrol 2027-01-02: comdirect.de fiyat listesi (Stand Aralık 2026), Pure Depot basın bülteni 17.02.2026
    weights: { DIRECT: 4, INVEST: 5, LOW_COST: 2, DIGITAL: 2, EXPAT: 0, CRYPTO: 0, BRANCH: -2, LOCAL: -1 },
    note: 'Commerzbank AG’nin markası. Girokonto; aylık 700 € gelen ödeme, ayda 3 mobil ödeme ya da 1 yatırım işleminden biriyle ücretsiz, aksi halde aylık 4,90 €. 500’den fazla ETF Sparplan ücretsiz; yeni başlayanlar için Şubat 2026’dan beri yalnızca uygulamadan yönetilen Pure Depot var.',
  },
  {
    id: 'consorsbank',
    name: 'Consorsbank',
    type: 'Direkt banka / broker (BNP Paribas)',
    // Kontrol 2027-01-02: 1.10.2025'ten beri tüm ETF Sparplan ücretsiz (basın bülteni); consorsbank.de/web/Girokonto
    weights: { DIRECT: 3, INVEST: 6, LOW_COST: 3, DIGITAL: 2, EXPAT: 0, CRYPTO: 0, BRANCH: -3, LOCAL: -2 },
    note: 'BNP Paribas grubu. 1 Ekim 2025’ten beri tüm ETF Sparplan’lar ücretsiz (1.700’den fazla ETF, aylık 10 €’dan). Girokonto 31 yaşından küçüklere veya aylık 700 € gelen ödemeyle ücretsiz, aksi halde aylık 4 €.',
  },
  {
    id: 'targobank',
    name: 'Targobank',
    type: 'Geleneksel banka (şubeli)',
    // Kontrol 2027-01-02: targobank.de girokonten, fiyat listesi 20.11.2026
    weights: { LOCAL: 3, BRANCH: 4, DIRECT: 1, INVEST: 1, DIGITAL: 1, LOW_COST: -1, EXPAT: 0, CRYPTO: 0 },
    note: 'Online-Konto aylık en az 600 € maaş ödemesiyle ücretsiz, aksi halde 3,95 €; Plus-Konto 1.000 € maaşla ücretsiz. 28 yaşından küçükler için Starter-Konto ücretsiz.',
  },
  {
    id: 'postbank',
    name: 'Postbank',
    type: 'Geleneksel banka (şubeli)',
    // Kontrol 2027-01-02: postbank.de girokonten ve im-profil; şube planı (basın 22.07.2024, nd 03.07.2026); Post acentelerinden çıkış (Handelsblatt 20.02.2024)
    weights: { LOCAL: 3, BRANCH: 4, DIRECT: 1, INVEST: 2, DIGITAL: 1, LOW_COST: -2, EXPAT: 0, CRYPTO: 0 },
    note: 'Deutsche Bank AG’nin bir şubesi. 2026 ortasında yaklaşık 380 şubesi vardı, hedef 320; Deutsche Post acentelerindeki bankacılık hizmetinin 2025 sonunda bitirileceği duyurulmuştu. Giro pur aylık 900 € gelen ödemeyle ücretsiz, aksi halde 5,90 €; 21 yaşına kadar Giro start direkt ücretsiz.',
  },
  {
    id: 'hvb',
    name: 'HypoVereinsbank (UniCredit)',
    type: 'Geleneksel banka',
    // Kontrol 2027-01-02: hypovereinsbank.de hesap modelleri (09.09.2026) ve valyou; uygulama ana işlevleri İngilizce
    weights: { LOCAL: 3, BRANCH: 3, DIRECT: 1, INVEST: 3, DIGITAL: 1, LOW_COST: -2, EXPAT: 1, CRYPTO: 0 },
    note: 'UniCredit grubu. Hesaplar aylık 0 € (26 yaşına kadar StartKonto) ile 14,90 € arasında; AktivKonto 4,90 €, PlusKonto 9,90 €. valyou sadakat programı hesap ücretini %25 ile %100 arasında düşürür; uygulamanın ana işlevleri İngilizce.',
  },
  {
    id: 'santander',
    name: 'Openbank by Santander',
    type: 'Banka (şubeli ve dijital)',
    // Kontrol 2027-01-02: Santander Almanya 28.09.2026'dan beri Openbank by Santander (basın bülteni); openbank.de fiyat listesi 18.11.2026; 1plus Visa artık yok
    weights: { LOCAL: 2, BRANCH: 2, DIRECT: 2, INVEST: 1, DIGITAL: 1, LOW_COST: 2, EXPAT: 0, CRYPTO: 0 },
    note: 'Santander’ın Almanya’daki bankası Eylül 2026’dan beri Openbank by Santander adını taşıyor. BestGiro gelir şartı olmadan ücretsiz; Haziran 2026’dan sonra açılan hesaplarda Visa Debit kartla dünya genelinde ayda 6 ücretsiz nakit çekme, yabancı para ücreti yok.',
  },
  {
    id: 'bunq',
    name: 'bunq',
    type: 'Mobil banka (AB fintech)',
    // Kontrol 2027-01-02: bunq.com/de-de/documents/pricing-sheet (01.01.2027); 1.1.2027'den beri Alman şubesi ve DE IBAN
    weights: { DIGITAL: 5, EXPAT: 4, DIRECT: 2, LOW_COST: 0, INVEST: 0, CRYPTO: 0, BRANCH: -5, LOCAL: -4 },
    note: 'Hollanda lisanslı banka; Ocak 2027’den beri Alman şubesi üzerinden DE IBAN veriyor. Core aylık 3,99 € (bakiye en az 100 € ise ücretsiz), Pro 9,99 €, Elite 19,99 €. Kimlik ve AB adresiyle açılıyor; vergi numarası ve gerekirse adres belgesi 90 gün içinde eklenebilir.',
  },
  {
    id: 'tomorrow',
    name: 'Tomorrow',
    type: 'Bankacılık uygulaması (sürdürülebilir odak)',
    // Kontrol 2027-01-02: tomorrow.one (ortak banka Solaris SE, planlar, expat sayfası)
    weights: { DIGITAL: 4, DIRECT: 2, LOW_COST: 1, EXPAT: 2, INVEST: 0, CRYPTO: 0, BRANCH: -5, LOCAL: -4 },
    note: 'Sürdürülebilir bankacılık uygulaması; hesaplar ortak banka Solaris SE üzerinden, mevduat 100.000 €’ya kadar güvencede. Uygulama ve destek İngilizce; fosil yakıt, silah ve fabrika çiftçiliğine yatırım yok. Hesap açmak için Almanya’daki güncel adrese kayıt (Anmeldung) gerekli.',
  },
  {
    id: 'wise',
    name: 'Wise',
    type: 'Ödeme kuruluşu (çoklu para / transfer)',
    // Kontrol 2027-01-02: wise.com yardım sayfaları (BE IBAN, DE IBAN verilmiyor, banka değil), wise.com/de/pricing
    weights: { DIGITAL: 4, EXPAT: 5, LOW_COST: 4, DIRECT: 1, INVEST: 0, CRYPTO: 0, BRANCH: -6, LOCAL: -5 },
    note: 'Uluslararası transferde referans: orta piyasa kuru ve şeffaf ücret, aylık ücret yok. EUR hesabı Belçika IBAN’ı (BE) ile geliyor, DE IBAN verilmiyor; bazı ödeyenler kabul etmeyebilir. Banka değil, Belçika lisanslı ödeme kuruluşu.',
  },
];

export const QUESTIONS: Question[] = [
  {
    id: 'q1',
    category: 'Profil',
    title: 'Almanya\'da ne zamandır yaşıyorsun?',
    desc: 'Yeni gelenler için dil/kurulum kolaylığı; yerleşik olanlar için şube/danışmanlık ihtiyaçları değişir.',
    type: 'single',
    options: [
      { key: 'new', label: 'Yeni geldim (0–1 yıl)', desc: 'Kurulum hızlı olsun.', add: { EXPAT: 3, DIGITAL: 2, DIRECT: 1 } },
      { key: 'mid', label: '1–5 yıl', desc: 'Dijital + sağlam denge.', add: { DIRECT: 2, DIGITAL: 1 } },
      { key: 'old', label: '5+ yıl', desc: 'Yerel işler de önemli.', add: { LOCAL: 2 } },
    ]
  },
  {
    id: 'q2',
    category: 'Profil',
    title: 'Almanca seviyen nasıl?',
    desc: 'Dil bariyeri varsa expat/dil-dostu ve güçlü uygulama desteği kritik olur.',
    type: 'single',
    options: [
      { key: 'low', label: 'Zayıf / İngilizce tercih', desc: 'Support & UI önemli.', add: { EXPAT: 3, DIGITAL: 2 } },
      { key: 'mid', label: 'Orta', desc: 'Denge.', add: { DIRECT: 2 } },
      { key: 'high', label: 'İyi / çok iyi', desc: 'Klasik bankalar da rahat.', add: { LOCAL: 2 } },
    ]
  },
  {
    id: 'q3',
    category: 'Profil',
    title: 'Yaşadığın yer daha çok…',
    desc: 'Şube/ATM ihtiyacı, yaşadığın lokasyona göre değişir.',
    type: 'single',
    options: [
      { key: 'city', label: 'Büyük şehir merkezi', desc: 'Mobil/dijital çok rahat.', add: { DIGITAL: 2 } },
      { key: 'suburb', label: 'Banliyö', desc: 'Direkt bankalar iyi denge.', add: { DIRECT: 2 } },
      { key: 'town', label: 'Küçük şehir/kasaba', desc: 'Şube yakınlığı önemli olabilir.', add: { LOCAL: 2, BRANCH: 2 } },
    ]
  },
  {
    id: 'q4',
    category: 'Şube & Nakit',
    title: 'Şubeye gitme ihtiyacın olur mu?',
    desc: 'Nakit yatırma, danışmanlık, özel işlemler…',
    type: 'single',
    options: [
      { key: 'never', label: 'Asla', desc: 'Tam dijital.', add: { DIGITAL: 3, DIRECT: 1 } },
      { key: 'rare', label: 'Nadiren', desc: 'Arada bir.', add: { DIRECT: 2 } },
      { key: 'often', label: 'Evet, önemli', desc: 'Şube şart.', add: { BRANCH: 4, LOCAL: 3 } },
    ]
  },
  {
    id: 'q5',
    category: 'Masraf & Ücretler',
    title: 'En çok hangisi canını sıkar?',
    desc: 'Birincil ağrı noktanı seç: buna göre öneri keskinleşir.',
    type: 'single',
    options: [
      { key: 'fees', label: 'Yüksek ücretler', desc: 'Masraf hassasiyeti.', add: { LOW_COST: 4 } },
      { key: 'app', label: 'Kötü mobil uygulama', desc: 'App-first.', add: { DIGITAL: 4 } },
      { key: 'support', label: 'Ulaşılamayan destek', desc: 'Şube/telefon önemli.', add: { BRANCH: 3, LOCAL: 1 } },
    ]
  },
  {
    id: 'q6',
    category: 'Masraf & Ücretler',
    title: 'Aylık hesap ücreti konusunda yaklaşımın?',
    desc: 'Ücret toleransı, banka tipini direkt etkiler.',
    type: 'single',
    options: [
      { key: 'nope', label: 'Asla', desc: '0€ hedef.', add: { LOW_COST: 4, DIGITAL: 1, DIRECT: 1 } },
      { key: 'maybe', label: 'Makul olursa', desc: 'Denge.', add: { DIRECT: 2 } },
      { key: 'ok', label: 'Sorun değil', desc: 'Şube/danışmanlık için ödeyebilirim.', add: { LOCAL: 2, BRANCH: 1 } },
    ]
  },
  {
    id: 'q7',
    category: 'Masraf & Ücretler',
    title: 'SEPA havale/transfer sıklığın?',
    desc: 'Sık transfer yapanlar için masraf + hız önemli.',
    type: 'single',
    options: [
      { key: 'often', label: 'Çok sık', desc: 'Masrafsız/hızlı olsun.', add: { LOW_COST: 2, DIGITAL: 2 } },
      { key: 'sometimes', label: 'Ara sıra', desc: 'Denge.', add: { DIRECT: 1 } },
      { key: 'rare', label: 'Nadiren', desc: 'Öncelik başka.', add: { LOCAL: 1 } },
    ]
  },
  {
    id: 'q8',
    category: 'Şube & Nakit',
    title: 'Nakit kullanımı senin için…',
    desc: 'Almanya\'da hâlâ nakit seven çok kişi var 🙂',
    type: 'single',
    options: [
      { key: 'none', label: 'Neredeyse hiç', desc: 'Tam kart.', add: { DIGITAL: 2 } },
      { key: 'some', label: 'Bazen', desc: 'Ara ara.', add: { DIRECT: 1 } },
      { key: 'often', label: 'Sık sık', desc: 'Nakit yatırma/çekme kolay olsun.', add: { BRANCH: 3, LOCAL: 2 } },
    ]
  },
  {
    id: 'q9',
    category: 'Şube & Nakit',
    title: 'ATM yakınlığı/erişimi önemli mi?',
    desc: 'Banliyöde/taşrada ATM ve şube fark yaratır.',
    type: 'single',
    options: [
      { key: 'no', label: 'Değil', desc: 'Dijital yaşam.', add: { DIGITAL: 1 } },
      { key: 'any', label: 'Evet ama fark etmez', desc: 'Genel erişim yeter.', add: { DIRECT: 2 } },
      { key: 'near', label: 'Evet, yakın olsun', desc: 'Yerel ağ avantaj.', add: { LOCAL: 2, BRANCH: 2 } },
    ]
  },
  {
    id: 'q10',
    category: 'Kart Tercihi',
    title: 'Kart tercihinde hangisi ağır basıyor?',
    desc: 'Debit vs kredi vs klasik Girocard.',
    type: 'single',
    options: [
      { key: 'debit', label: 'Sadece debit', desc: 'Basit.', add: { DIGITAL: 1 } },
      { key: 'both', label: 'Debit + kredi', desc: 'Esneklik.', add: { DIRECT: 2 } },
      { key: 'giro', label: 'Klasik (Girocard vs.)', desc: 'Yerel uyum.', add: { LOCAL: 2 } },
    ]
  },
  {
    id: 'q11',
    category: 'Yatırım',
    title: 'Borsa/ETF yatırımı yapıyor musun?',
    desc: 'Yatırım odaklı bankalar/brokerlar farklı.',
    type: 'single',
    options: [
      { key: 'active', label: 'Evet, aktif', desc: 'Sık al-sat / düzenli yatırım.', add: { INVEST: 4, LOW_COST: 2 } },
      { key: 'sometimes', label: 'Ara sıra', desc: 'Kolay olsun.', add: { INVEST: 2 } },
      { key: 'no', label: 'Hayır', desc: 'Şimdilik yok.', add: {} },
    ]
  },
  {
    id: 'q12',
    category: 'Yatırım',
    title: 'Yatırımda senin için en önemli şey?',
    desc: 'Komisyon mu, güven mi, kullanım kolaylığı mı?',
    type: 'single',
    options: [
      { key: 'fees', label: 'Düşük komisyon', desc: 'Masraf kritik.', add: { INVEST: 2, LOW_COST: 3 } },
      { key: 'trust', label: 'Banka güvencesi', desc: 'Klasik güven.', add: { LOCAL: 2 } },
      { key: 'easy', label: 'Mobil kolaylık', desc: 'Tek app.', add: { DIGITAL: 2, INVEST: 1 } },
    ]
  },
  {
    id: 'q13',
    category: 'Kripto',
    title: 'Kripto ile ilişkin nedir?',
    desc: 'Kripto aktifse doğru kanal seçimi çok fark eder.',
    type: 'single',
    options: [
      { key: 'active', label: 'Aktif alım-satım', desc: 'Kripto şart.', add: { CRYPTO: 4, DIGITAL: 2 } },
      { key: 'curious', label: 'Merak ediyorum', desc: 'Denemelik.', add: { CRYPTO: 2 } },
      { key: 'none', label: 'Hiç ilgim yok', desc: 'Gerek yok.', add: {} },
    ]
  },
  {
    id: 'q14',
    category: 'Kripto',
    title: 'Kripto nerede dursun istersin?',
    desc: 'Bankada mı, ayrı platformda mı?',
    type: 'single',
    options: [
      { key: 'inbank', label: 'Bankada/uygulamada olsun', desc: 'Tek yer.', add: { CRYPTO: 3, DIGITAL: 1 } },
      { key: 'separate', label: 'Ayrı platform olur', desc: 'Önemli değil.', add: { INVEST: 1 } },
      { key: 'no', label: 'Hiç gerek yok', desc: 'Kapat gitsin.', add: { LOCAL: 1 } },
    ]
  },
  {
    id: 'q15',
    category: 'Kullanım Tercihi',
    title: 'Finansı tek uygulamada mı yönetmek istersin?',
    desc: 'Bankacılık + yatırım + kripto gibi.',
    type: 'single',
    options: [
      { key: 'one', label: 'Evet, tek uygulama', desc: 'Basit.', add: { DIGITAL: 3 } },
      { key: 'any', label: 'Fark etmez', desc: 'Denge.', add: { DIRECT: 1 } },
      { key: 'separate', label: 'Ayrı olsun', desc: 'Daha kontrollü.', add: { LOCAL: 1 } },
    ]
  },
  {
    id: 'q16',
    category: 'Kullanım Tercihi',
    title: 'Banka seçerken en önemli kriter hangisi?',
    desc: 'Tek bir şey seç: algoritma bunu \'weight\' gibi kullanır.',
    type: 'single',
    options: [
      { key: 'trust', label: 'Güven & köklülük', desc: 'Klasik.', add: { LOCAL: 3, BRANCH: 1 } },
      { key: 'speed', label: 'Hız & teknoloji', desc: 'Modern.', add: { DIGITAL: 3 } },
      { key: 'balance', label: 'Dengeli olsun', desc: 'Direkt bankalar.', add: { DIRECT: 3 } },
    ]
  },
  {
    id: 'q17',
    category: 'Güven & Destek',
    title: 'Müşteri hizmetlerine erişim beklentin?',
    desc: 'Telefon/şube/online chat farkı.',
    type: 'single',
    options: [
      { key: 'high', label: 'Çok önemli', desc: 'Ulaşayım.', add: { BRANCH: 3, LOCAL: 1 } },
      { key: 'mid', label: 'Orta', desc: 'Ara sıra.', add: { DIRECT: 2 } },
      { key: 'low', label: 'Hiç önemli değil', desc: 'Self-serve.', add: { DIGITAL: 2 } },
    ]
  },
  {
    id: 'q18',
    category: 'Güven & Destek',
    title: 'Hesabın bloke/kapanma riski seni ne kadar gerer?',
    desc: 'KYC/AML süreçleri bazı fintechlerde daha sert hissedilebilir.',
    type: 'single',
    options: [
      { key: 'yes', label: 'Evet, çok gerer', desc: 'Daha klasik isterim.', add: { LOCAL: 2, DIRECT: 1 } },
      { key: 'some', label: 'Biraz', desc: 'Denge.', add: { DIRECT: 1 } },
      { key: 'no', label: 'Hayır', desc: 'Sorun değil.', add: { DIGITAL: 1 } },
    ]
  },
  {
    id: 'q19',
    category: 'Güven & Destek',
    title: 'Banka değiştirmeye ne kadar açıksın?',
    desc: 'Esneklik yüksekse fintech/dijital daha mantıklı olur.',
    type: 'single',
    options: [
      { key: 'open', label: 'Çok açık', desc: 'Deneyeyim.', add: { DIGITAL: 2 } },
      { key: 'maybe', label: 'Gerekirse', desc: 'Denge.', add: { DIRECT: 1 } },
      { key: 'hard', label: 'Zor', desc: 'Kök saldım.', add: { LOCAL: 2 } },
    ]
  },
  {
    id: 'q20',
    category: 'Genel Tercih',
    title: 'İdeal banka senin için hangisi?',
    desc: 'Son soru: içgüdüsel tercihin.',
    type: 'single',
    options: [
      { key: 'free', label: 'Masrafsız & mobil', desc: '0€ + iyi app.', add: { DIGITAL: 2, LOW_COST: 2 } },
      { key: 'balanced', label: 'Dengeli & güvenli', desc: 'Online ama sağlam.', add: { DIRECT: 2 } },
      { key: 'branch', label: 'Şubeli & klasik', desc: 'Yüz yüze.', add: { LOCAL: 2, BRANCH: 2 } },
    ]
  },
];
