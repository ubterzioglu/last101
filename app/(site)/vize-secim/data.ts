// Vize seçim aracı: karar ağacı soruları ve vize sonuçları.
//
// Yıla bağlı eşikler aşağıda tek yerde tutulur; her değerin kaynağı ve kontrol tarihi yanında.
// Bir 2027 değeri resmî olarak yayımlanmadıysa tahmin edilmez: sorular 2026 değerleriyle
// sorulur ve metinde görünür bir not bulunur.

import type { DataReview } from '@/lib/data-review';

export interface Option { key: string; label: string; next: string; }
export interface Question { id: string; text: string; hint?: string; options: Option[]; }
export interface VisaResult {
  id: string; title: string; subtitle: string;
  color: 'blue' | 'green' | 'yellow' | 'orange' | 'red';
  requirements: string[]; steps: string[]; note?: string;
}

// ── Yıllık eşikler ──────────────────────────────────────────────────────────

// EU Mavi Kart (§18g AufenthG): genel eşik emeklilik sigortası tavanının (BBG RV) %50'si; kıtlık
// meslekleri, son 3 yılda mezun olanlar ve diplomasız BT uzmanları (§18g Abs. 2) için %45,3'ü.
// 2026: BMI Bekanntmachung vom 2.12.2025, BAnz AT 18.12.2025 B3 (kontrol: 2026-12-30)
//   https://www.bundesanzeiger.de/pub/publication/REViP4bN6jVdpGxPaiQ/content/REViP4bN6jVdpGxPaiQ/BAnz%20AT%2018.12.2025%20B3.pdf
// 2027: BBG RV 2027 = 106.200 € (SV-Rechengrößenverordnung 2027) -> formüle göre 53.100 € / 48.108,60 €.
//   BMI'nin 2027 duyurusu (§18g Abs. 7) 2026-12-30 itibarıyla Bundesanzeiger'de bulunamadı -> provisional.
//   https://www.gesetze-im-internet.de/aufenthg_2004/__18g.html
const BLUE_CARD_2026 = '50.700 €';
const BLUE_CARD_REDUCED_2026 = '45.934,20 €';
const BLUE_CARD_2027_EXPECTED = '53.100 €';
const BLUE_CARD_REDUCED_2027_EXPECTED = '48.108,60 €';

// Diplomasız BT uzmanı (§19c Abs. 2 AufenthG + §6 BeschV): son 5 yılda en az 2 yıl deneyim,
// maaş BBG RV'nin en az %45'i (toplu sözleşmeye bağlı işverende eşik aranmaz), BT'de
// yeterlilik belgesi şartı yok. 2026: 45 % x 101.400 € = 45.630 € (make-it-in-germany.com
// "Lebensunterhaltssicherung" tablosu ile aynı; kontrol: 2026-12-30).
//   https://www.gesetze-im-internet.de/beschv_2013/__6.html
const IT_SALARY_2026 = '45.630 €';

// 45 yaş ve üzeri ilk §18a/§18b izni: maaş BBG RV'nin en az %55'i veya yeterli emeklilik güvencesi
// (§18 Abs. 2 Nr. 5 AufenthG). 2026: 55 % x 101.400 € = 55.770 €. Kontrol: 2026-12-30.
//   https://www.gesetze-im-internet.de/aufenthg_2004/__18.html
const AGE45_SALARY_2026 = '55.770 €';

// Chancenkarte (§20a AufenthG) geçim güvencesi 2026: aylık 1.091 € (Handbook Germany,
// make-it-in-germany.com; 2027 tutarı henüz yayımlanmadı). Kontrol: 2026-12-30.
//   https://handbookgermany.de/de/opportunity-card
//   https://www.gesetze-im-internet.de/aufenthg_2004/__20a.html
const CHANCENKARTE_FUNDS_2026 = '1.091 €';

// Öğrenci bloke hesabı (§16b): 2026 aylık 992 €, yıllık 11.904 € (make-it-in-germany.com). Kontrol: 2026-12-30.
const BLOCKED_ACCOUNT_2026 = 'aylık 992 € (yıllık 11.904 €)';

// Vize ücretleri: Schengen (C) 90 € (11.06.2024'ten beri), ulusal vize (D) 75 €.
//   https://www.auswaertiges-amt.de/en/-/2658682 (kontrol: 2026-12-30)
const SCHENGEN_FEE = '90 €';
const NATIONAL_VISA_FEE = '75 €';

// Asgari Ausbildung ücreti (§17 BBiG), 2027'de başlayan eğitimler: 1. yıl 764 €, 2. yıl 902 €,
// 3. yıl 1.031 €, 4. yıl 1.070 € (BIBB, 07.10.2026). Kontrol: 2026-12-30.
//   https://www.bibb.de/de/pressemitteilung_229684.php
const AUSBILDUNG_MIN_PAY_2027 = '1. yıl 764 €, 2. yıl 902 €, 3. yıl 1.031 €, 4. yıl 1.070 €';

const PROVISIONAL_2027 = '2027 değerleri resmî olarak yayımlandığında güncellenecek; sorular 2026 değerleriyle soruluyor.';

/** Last check, sources and the visible provisional note for the wizard's yearly figures. */
export const VISA_DATA_REVIEW: DataReview = {
  reviewedAt: '2026-12-30',
  provisional: true,
  provisionalNote: `${PROVISIONAL_2027} 2027 Mavi Kart eşiklerinin yasal formüle göre ${BLUE_CARD_2027_EXPECTED} / ${BLUE_CARD_REDUCED_2027_EXPECTED} olması bekleniyor.`,
  sources: [
    { label: 'BAnz AT 18.12.2025 B3 (Mavi Kart 2026)', url: 'https://www.bundesanzeiger.de/pub/publication/REViP4bN6jVdpGxPaiQ/content/REViP4bN6jVdpGxPaiQ/BAnz%20AT%2018.12.2025%20B3.pdf' },
    { label: '§18g AufenthG', url: 'https://www.gesetze-im-internet.de/aufenthg_2004/__18g.html' },
    { label: '§20a AufenthG (Chancenkarte)', url: 'https://www.gesetze-im-internet.de/aufenthg_2004/__20a.html' },
    { label: '§6 BeschV', url: 'https://www.gesetze-im-internet.de/beschv_2013/__6.html' },
    { label: 'Auswärtiges Amt: Schengen vize ücreti', url: 'https://www.auswaertiges-amt.de/en/-/2658682' },
    { label: 'BIBB: asgari Ausbildung ücreti 2027', url: 'https://www.bibb.de/de/pressemitteilung_229684.php' },
  ],
};

export const QUESTIONS: Question[] = [
  {
    id: 'Q02',
    text: "Almanya'ya gidişinizin temel amacı nedir?",
    options: [
      { key: 'work',       label: 'Çalışmak / Kariyer yapmak',                          next: 'Q03' },
      { key: 'study',      label: 'Üniversite / Yüksek lisans okumak',                  next: 'Q_STUDY' },
      { key: 'ausbildung', label: 'Meslek eğitimi (Ausbildung)',                        next: 'Q_AUSB' },
      { key: 'family',     label: "Almanya'daki aile bireylerime katılmak",             next: 'Q_FAM' },
      { key: 'research',   label: 'Araştırma / Doktora programı',                       next: 'RESULT:RESEARCH' },
      { key: 'selfemploy', label: 'Serbest meslek / Girişimcilik',                      next: 'Q_SELF' },
      { key: 'language',   label: 'Almanca dil kursu almak',                            next: 'RESULT:LANGUAGE_VISA' },
      { key: 'shortstay',  label: 'Kısa ziyaret / Turizm / İş görüşmesi (≤90 gün)',     next: 'RESULT:SCHENGEN' },
    ],
  },

  // ── ÇALIŞMA KOLU ──────────────────────────────────────────────────────────
  {
    id: 'Q03',
    text: "Almanya'dan yazılı iş teklifiniz (sözleşmeniz) var mı?",
    options: [
      { key: 'yes', label: 'Evet, imzalı iş sözleşmem var', next: 'Q04' },
      { key: 'no',  label: 'Hayır, henüz iş arıyorum',      next: 'Q09' },
    ],
  },
  {
    id: 'Q04',
    text: 'Üniversite diplomanız var mı ve Almanya tarafından tanınıyor mu?',
    hint: 'Lisans veya üzeri. Tanınırlık için anabin.kmk.org kontrol edilebilir.',
    options: [
      { key: 'yes',     label: 'Evet, tanınmış / tanınabilir diplomam var',          next: 'Q05' },
      { key: 'process', label: 'Diplomam var ama tanınma süreci devam ediyor',       next: 'RESULT:RECOGNITION_VISA' },
      { key: 'no',      label: 'Hayır, üniversite diplomam yok',                     next: 'Q07' },
    ],
  },
  {
    id: 'Q05',
    text: 'İş teklifindeki yıllık brüt maaş ne kadar?',
    hint: `EU Mavi Kart eşiği 2026'da ${BLUE_CARD_2026}; kıtlık meslekleri ve son 3 yılda mezun olanlar için ${BLUE_CARD_REDUCED_2026}. ${PROVISIONAL_2027} Yasal formüle göre 2027 eşikleri ${BLUE_CARD_2027_EXPECTED} / ${BLUE_CARD_REDUCED_2027_EXPECTED} olacak.`,
    options: [
      { key: 'high', label: `${BLUE_CARD_2026} ve üzeri`,                               next: 'RESULT:BLUE_CARD' },
      { key: 'mid',  label: `${BLUE_CARD_REDUCED_2026} – ${BLUE_CARD_2026} arası`,      next: 'Q06' },
      { key: 'low',  label: `${BLUE_CARD_REDUCED_2026} altında`,                        next: 'Q05B' },
    ],
  },
  {
    id: 'Q05B',
    text: 'Diplomanızın resmi Alman tanınma belgesi (KMK / ZAB) var mı?',
    hint: 'Fachkräftevisa başvurusunda diplomanın tanınmış olması şarttır (anabin H+ ve eşdeğer bölüm ya da ZAB belgesi).',
    options: [
      { key: 'yes',     label: 'Evet, resmi tanınma belgem var',  next: 'RESULT:FACHKRAFT_UNI' },
      { key: 'process', label: 'Başvurdum, süreç devam ediyor',   next: 'RESULT:RECOGNITION_VISA' },
      { key: 'no',      label: 'Hayır / Henüz başvurmadım',       next: 'Q07' },
    ],
  },
  {
    id: 'Q06',
    text: `Aşağıdakilerden biri sizin için geçerli mi? (${BLUE_CARD_REDUCED_2026} – ${BLUE_CARD_2026} maaş aralığı için)`,
    hint: 'Kıtlık meslekleri ve yeni mezunlar EU Mavi Kart\'ı daha düşük maaş eşiğiyle alabilir (§18g Abs. 1 AufenthG).',
    options: [
      { key: 'stem',     label: 'Mühendislik, BT, matematik veya doğa bilimleri',                        next: 'RESULT:BLUE_CARD' },
      { key: 'health',   label: 'Hekimlik, diş hekimliği, eczacılık, veterinerlik, akademik hemşirelik veya öğretmenlik', next: 'RESULT:BLUE_CARD' },
      { key: 'graduate', label: 'Diplomamı son 3 yıl içinde aldım',                                     next: 'RESULT:BLUE_CARD' },
      { key: 'other',    label: 'Hiçbiri / diğer bir alan',                                              next: 'RESULT:FACHKRAFT_UNI' },
    ],
  },
  {
    id: 'Q07',
    text: 'BT / Yazılım alanında mı çalışacaksınız?',
    hint: `Diploma olmadan BT uzmanı olarak çalışmak mümkündür: son 5 yılda en az 2 yıl deneyim ve 2026'da en az ${IT_SALARY_2026} yıllık brüt maaş (§19c AufenthG, §6 BeschV).`,
    options: [
      { key: 'yes', label: 'Evet, son 5 yılda en az 2 yıl BT / yazılım deneyimim var',  next: 'RESULT:IT_SPECIALIST' },
      { key: 'no',  label: 'Hayır / daha az deneyimim var',                             next: 'Q08' },
    ],
  },
  {
    id: 'Q08',
    text: "Almanya'da tanınan mesleki eğitim sertifikanız var mı? (IHK, HWK vb.)",
    options: [
      { key: 'yes',     label: 'Evet, tanınmış mesleki sertifikam var',           next: 'RESULT:FACHKRAFT_VOC' },
      { key: 'process', label: 'Tanınma başvurusu yaptım, süreci bekliyorum',     next: 'RESULT:RECOGNITION_VISA' },
      { key: 'no',      label: 'Hayır',                                            next: 'RESULT:LIMITED' },
    ],
  },

  // ── İŞ ARAMA KOLU ─────────────────────────────────────────────────────────
  {
    id: 'Q09',
    text: 'Üniversite diplomanız var mı ve Almanya\'da tanındı mı?',
    hint: 'Almanya\'da tam tanınan diplomayla Chancenkarte puansız alınır; tanınma yoksa puan sistemi uygulanır.',
    options: [
      { key: 'yes',     label: 'Evet, diplomam Almanya\'da tam tanınıyor (anabin H+ / ZAB)',   next: 'RESULT:JOB_SEEKER' },
      { key: 'notyet',  label: 'Diplomam var ama Almanya\'da tanınma yaptırmadım',             next: 'Q11' },
      { key: 'process', label: 'Diplomam var, tanınma süreci devam ediyor',                   next: 'RESULT:RECOGNITION_VISA' },
      { key: 'no',      label: 'Hayır, üniversite diplomam yok',                              next: 'Q12' },
    ],
  },
  {
    id: 'Q11',
    text: 'Almanca dil seviyeniz nedir?',
    hint: 'Chancenkarte puan yolunda asgari şart Almanca A1 veya İngilizce B2\'dir. Almanca A2 1, B1 2, B2 ve üzeri 3 puan getirir.',
    options: [
      { key: 'b2plus', label: 'B2 veya üzeri (ileri düzey)',   next: 'Q11B' },
      { key: 'a1b1',   label: 'A1 – B1 arası (temel / orta)',   next: 'Q11B' },
      { key: 'none',   label: 'Almancam yok',                   next: 'Q11C' },
    ],
  },
  {
    id: 'Q11C',
    text: 'İngilizceniz en az B2 seviyesinde mi?',
    hint: 'Almanca bilmiyorsanız Chancenkarte için en az B2 İngilizce gerekir.',
    options: [
      { key: 'yes', label: 'Evet, İngilizcem B2 veya üzeri',  next: 'Q11B' },
      { key: 'no',  label: 'Hayır',                            next: 'RESULT:LANGUAGE_VISA' },
    ],
  },
  {
    id: 'Q11B',
    text: 'Toplam 6 puana ulaşıyor musunuz?',
    hint: 'Puanlar: Almanya\'da kısmi tanınma 4; son 7 yılda 5 yıl deneyim veya Almanca B2 3; Almanca B1, son 5 yılda 2 yıl deneyim veya 35 yaş altı 2; Almanca A2, 35–40 yaş, İngilizce C1, son 5 yılda 6 ay Almanya\'da kalış, kıtlık mesleği veya şartları sağlayan partner 1\'er puan.',
    options: [
      { key: 'yes', label: 'Evet, en az 6 puanım var',              next: 'RESULT:CHANCENKARTE' },
      { key: 'no',  label: 'Hayır, 6 puanın altında kalıyorum',     next: 'RESULT:LANGUAGE_VISA' },
    ],
  },
  {
    id: 'Q12',
    text: "Almanya'da tanınan mesleki eğitim sertifikanız var mı? (IHK, HWK vb.)",
    options: [
      { key: 'yes',     label: 'Evet, tanınmış mesleki sertifikam var',                              next: 'RESULT:JOB_SEEKER_VOC' },
      { key: 'foreign', label: 'Türkiye\'de devletçe tanınan en az 2 yıllık meslek eğitimim var',     next: 'Q11' },
      { key: 'process', label: 'Tanınma başvurusu yaptım, bekliyorum',                              next: 'RESULT:RECOGNITION_VISA' },
      { key: 'no',      label: 'Hayır',                                                              next: 'Q12B' },
    ],
  },
  {
    id: 'Q12B',
    text: 'BT / Yazılım alanında deneyiminiz var mı?',
    hint: 'Diplomasız BT uzmanları da çalışabilir ama Almanya\'dan iş teklifi gerekir.',
    options: [
      { key: 'yes', label: 'Evet, son 5 yılda en az 2 yıl BT / yazılım deneyimim var',  next: 'RESULT:LIMITED_IT' },
      { key: 'no',  label: 'Hayır',                                                    next: 'RESULT:LIMITED' },
    ],
  },

  // ── ÜNİVERSİTE KOLU ───────────────────────────────────────────────────────
  {
    id: 'Q_STUDY',
    text: 'Ne tür bir eğitim almak istiyorsunuz?',
    options: [
      { key: 'bachelor',       label: 'Lisans / Yüksek lisans (kabul mektubum var)',       next: 'RESULT:STUDENT' },
      { key: 'bachelor_apply', label: 'Lisans / Yüksek lisans (henüz başvurmadım)',        next: 'RESULT:STUDENT_APPLY' },
      { key: 'phd',            label: 'Doktora / Araştırma programı',                      next: 'RESULT:RESEARCH' },
      { key: 'studienkolleg',  label: 'Studienkolleg (lise denkliği / hazırlık yılı)',     next: 'RESULT:STUDIENKOLLEG' },
    ],
  },

  // ── AUSBİLDUNG KOLU ───────────────────────────────────────────────────────
  {
    id: 'Q_AUSB',
    text: "Almanya'dan imzalı Ausbildung sözleşmeniz (Ausbildungsvertrag) var mı?",
    hint: 'Sözleşme, vize başvurusunun temelidir.',
    options: [
      { key: 'yes', label: 'Evet, imzalı sözleşmem var',  next: 'Q_AUSB2' },
      { key: 'no',  label: 'Hayır, henüz arıyorum',       next: 'RESULT:AUSBILDUNG' },
    ],
  },
  {
    id: 'Q_AUSB2',
    text: 'Almanca dil seviyeniz nedir?',
    hint: 'Çoğu Ausbildung programı en az B1 Almanca gerektirmektedir.',
    options: [
      { key: 'b1plus', label: 'B1 veya üzeri',                    next: 'RESULT:AUSBILDUNG' },
      { key: 'a2',     label: 'A1 – A2 arası (temel düzey)',      next: 'RESULT:AUSBILDUNG_PREP' },
      { key: 'none',   label: 'Almancam yok / sıfır başlangıç',   next: 'RESULT:AUSBILDUNG_PREP' },
    ],
  },

  // ── AİLE BİRLEŞİMİ KOLU ───────────────────────────────────────────────────
  {
    id: 'Q_FAM',
    text: "Almanya'da sizden önce giden, yanına katılmak istediğiniz kişi kim?",
    options: [
      { key: 'spouse', label: 'Eş veya kayıtlı partner (Lebenspartner)',                   next: 'Q_FAM2' },
      { key: 'parent', label: 'Anne / babam (onların yanına gidiyorum, 18+ yetişkin)',     next: 'RESULT:FAMILY_ADULT' },
      { key: 'child',  label: 'Ebeveynimin yanına (reşit değilim, 18 altı)',               next: 'RESULT:FAMILY' },
    ],
  },
  {
    id: 'Q_FAM2',
    text: "Almanya'daki eşinizin oturma izni türü nedir?",
    hint: 'İzin türü, aile birleşimi şartlarını ve A1 zorunluluğunu doğrudan etkiler.',
    options: [
      { key: 'bluecard', label: 'EU Mavi Kart',                                                       next: 'RESULT:FAMILY_BLUE' },
      { key: 'skilled',  label: 'Nitelikli çalışan, BT uzmanı veya araştırmacı izni (§18a, §18b, §19c, §18d)', next: 'RESULT:FAMILY_BLUE' },
      { key: 'nied',     label: 'Niederlassungserlaubnis (kalıcı oturma izni)',                       next: 'Q_FAM3' },
      { key: 'work',     label: 'Alman vatandaşı ya da diğer bir oturma izni',                        next: 'Q_FAM3' },
      { key: 'refugee',  label: 'Mülteci / İnsani koruma statüsü',                                    next: 'RESULT:FAMILY_REFUGEE' },
    ],
  },
  {
    id: 'Q_FAM3',
    text: 'A1 Almanca sertifikanız var mı?',
    hint: 'Alman vatandaşının, kalıcı oturma izni sahibinin ve diğer izin sahiplerinin eşi için genellikle A1 dil seviyesi zorunludur.',
    options: [
      { key: 'yes', label: 'Evet, A1 veya üzeri Almanca sertifikam var',  next: 'RESULT:FAMILY' },
      { key: 'no',  label: 'Hayır, henüz Almancam yok',                   next: 'RESULT:FAMILY_NO_GERMAN' },
    ],
  },

  // ── SERBEST MESLEK KOLU ───────────────────────────────────────────────────
  {
    id: 'Q_SELF',
    text: 'Serbest meslek türünüz nedir?',
    hint: '"Freie Berufe" kapsamındaki freelancerlar ile şirket kuranlar için farklı süreçler geçerlidir.',
    options: [
      { key: 'freelancer', label: 'Freelancer: BT, tasarım, danışmanlık, içerik üretimi',  next: 'RESULT:FREELANCER' },
      { key: 'artist',     label: 'Sanat / Kültür / Medya alanında serbest çalışma',       next: 'RESULT:FREELANCER' },
      { key: 'startup',    label: 'Şirket kurmak / Girişimcilik / E-ticaret',              next: 'RESULT:SELF_EMPLOY' },
    ],
  },
];

export const RESULTS: VisaResult[] = [
  // ── YENİ SONUÇLAR ─────────────────────────────────────────────────────────
  {
    id: 'SCHENGEN',
    title: 'Schengen Vizesi',
    subtitle: 'Kısa Süreli C Vizesi: Turizm / İş Ziyareti / Aile Ziyareti',
    color: 'green',
    requirements: [
      'Geçerli pasaport (en az 6 ay geçerli, 2 boş sayfa)',
      'Geri dönüş uçak bileti',
      'Seyahat sağlık sigortası (minimum 30.000 € teminat)',
      'Konaklama kanıtı (otel rezervasyonu veya davetiye mektubu)',
      'Finansal yeterlilik kanıtı (banka hesap özeti)',
      'Kalış amacına göre ek belgeler (davet mektubu, iş görüşme belgesi vb.)',
    ],
    steps: [
      'Almanya Büyükelçiliği / başkonsolosluğu veya yetkili vize merkezinden randevu alın',
      'Başvuru formunu doldurup belgelerinizi hazırlayın',
      `Vize ücretini ödeyin (${SCHENGEN_FEE}; vize merkezi hizmet bedeli ayrıca alınır)`,
      'Biyometrik fotoğraf ve parmak izi için şahsen başvurun',
      'İşlem süresi dönem ve temsilciliğe göre değişir; seyahatten en az birkaç hafta önce başvurun',
    ],
    note: 'Schengen vizesiyle 180 günlük periyotta en fazla 90 gün kalabilirsiniz. Bu süre uzatılamaz; aşılırsa ciddi yaptırımlar uygulanır.',
  },
  {
    id: 'LANGUAGE_VISA',
    title: 'Dil Kursu Vizesi',
    subtitle: 'Almanca Dil Kursu: Ulusal Vize (D Vizesi, 3 aydan uzun)',
    color: 'green',
    requirements: [
      'Almanya\'daki dil okulundan kayıt / kabul belgesi (yoğun kurs)',
      '3 aydan uzun kurs için ulusal vize (D vizesi) gerekir',
      `Finansal yeterlilik (öğrenci tutarı kadar, 2026: ${BLOCKED_ACCOUNT_2026})`,
      'Sağlık sigortası',
      'Konaklama adresi veya yurt rezervasyonu',
    ],
    steps: [
      'Goethe-Institut, telc veya özel bir dil okulu seçin ve kayıt yaptırın',
      '3 aydan kısa kurslar için Schengen vizesi yeterlidir',
      `3 ayı geçen kurslar için ulusal vize randevusu alın (vize ücreti ${NATIONAL_VISA_FEE})`,
      'Finansal kanıt için bloke hesap hazırlayın',
      'Kursu bitirince Ausbildung, üniversite veya Chancenkarte süreçlerine geçebilirsiniz',
    ],
    note: 'Almanca öğrenmek; Ausbildung, Chancenkarte (B1 2 puan, B2 3 puan) ve aile birleşimi vizelerinde ciddi avantaj sağlar. Erken başlamak her zaman kazandırır.',
  },
  {
    id: 'RECOGNITION_VISA',
    title: 'Tanınma Hazırlık Vizesi',
    subtitle: 'Anerkennungsvisum: Denklik Süreci (§16d AufenthG)',
    color: 'yellow',
    requirements: [
      'Almanya\'da tanınma süreci başlatılmış diploma veya mesleki sertifika',
      'Tanınma otoritesinden ön inceleme veya süreç belgesi',
      'Mümkünse işverenin bekleme taahhüdü (Beschäftigungszusage)',
      'Finansal yeterlilik (banka hesabı)',
      'Sağlık sigortası',
    ],
    steps: [
      'Diplomanızın durumunu anerkennung-in-deutschland.de üzerinden kontrol edin',
      'İlgili tanınma otoritesine (ZAB, IHK, HWK veya Landesbehörde) başvurun',
      'Süreç belgesini veya ön onayı alın',
      'Almanya Büyükelçiliği\'ne §16d AufenthG kapsamında başvurun',
      'Almanya\'ya gelerek tanınma sürecini tamamlayın',
      'Tanınma tamamlanınca Fachkräftevisa veya Mavi Kart\'a geçiş yapın',
    ],
    note: 'Tanınma ortalama 3–6 ay sürebilir. §16d kapsamında (ör. tanınma ortaklığı) bazı durumlarda tanınma tamamlanmadan çalışmaya başlamak mümkündür.',
  },
  {
    id: 'FREELANCER',
    title: 'Serbest Meslek Vizesi (Freiberufler)',
    subtitle: 'Freelancer / Bağımsız Uzman: §21 Abs. 5 AufenthG',
    color: 'orange',
    requirements: [
      'BT, tasarım, danışmanlık, sanat veya medya alanında faaliyet',
      'Almanya\'dan veya uluslararası müşteri sözleşmeleri / iş teklifleri',
      'Mesleki yeterlilik belgesi (diploma veya güçlü portföy)',
      'Yeterli başlangıç sermayesi (en az 6 aylık yaşam gideri önerilir)',
      'Sağlık sigortası',
    ],
    steps: [
      'Müşteri sözleşmelerini veya iş tekliflerini toplayın',
      'Portföy ve mesleki referans mektupları hazırlayın',
      'Kısa bir iş planı oluşturun (Almanca tercih edilir)',
      'Almanya Büyükelçiliği\'ne §21 Abs. 5 AufenthG kapsamında başvurun',
      'Almanya\'ya gelince Finanzamt\'a kayıt olun (Steuernummer alın)',
      'Gerekirse "Freiberufler" statüsünü Finanzamt\'a teyit ettirin',
    ],
    note: 'BT geliştiricileri, tasarımcılar ve danışmanlar genellikle "freie Berufe" (serbest meslek) kapsamına girer ve şirket kurmaksızın bağımsız çalışabilir.',
  },
  {
    id: 'STUDENT_APPLY',
    title: 'Önce Üniversiteye Başvurun',
    subtitle: 'Kabul mektubunuz olmadan öğrenci vizesi başvurusu mümkün değildir',
    color: 'yellow',
    requirements: [
      'Üniversiteden kabul mektubu (Zulassungsbescheid)',
      'Almanca veya İngilizce dil yeterliliği (programa göre)',
      'Lise diploması veya Studienkolleg denklik belgesi',
      `Bloke hesap: 2026'da ${BLOCKED_ACCOUNT_2026}`,
      'Sağlık sigortası',
    ],
    steps: [
      'uni-assist.de üzerinden veya üniversite sitesinden başvurun',
      'DAAD burs olanaklarını araştırın (daad.de)',
      'Almanca gerekiyorsa TestDaF veya DSH sınavına hazırlanın',
      'Kabul mektubunu aldıktan sonra vize başvurusu yapın',
      'Yetkili bir sağlayıcı üzerinden bloke hesap açın',
    ],
    note: 'Türkiye mezunları için uni-assist.de üzerinden başvuru çoğu üniversitede zorunludur. Başvuru dönemleri: Ocak (yaz yarıyılı / Sommersemester) ve Mayıs–Temmuz (kış yarıyılı / Wintersemester).',
  },
  {
    id: 'STUDIENKOLLEG',
    title: 'Studienkolleg Vizesi',
    subtitle: 'Yükseköğretime Hazırlık: Feststellungsprüfung Sınavı',
    color: 'green',
    requirements: [
      'Studienkolleg\'den kabul mektubu',
      'Türk lise diploması (Almanya\'da doğrudan kabul görmeyen durumlarda gerekli)',
      'Almanca dil seviyesi B1–B2 (programa göre)',
      `Bloke hesap: 2026'da ${BLOCKED_ACCOUNT_2026}`,
      'Sağlık sigortası',
    ],
    steps: [
      'Studienkolleg\'e uni-assist.de veya doğrudan başvurun',
      'Almanca dil sertifikası (B1/B2) alın',
      'Kabul sonrası öğrenci vizesiyle Almanya\'ya gelin',
      '1 yıllık hazırlığı tamamlayın',
      'Feststellungsprüfung sınavını geçerek istediğiniz üniversiteye başvurun',
    ],
    note: 'Türk lise diplomasının kabul durumu anabin.kmk.org üzerinden kontrol edilebilir. Bazı üniversiteler Studienkolleg olmadan da kabul edebilir.',
  },
  {
    id: 'AUSBILDUNG_PREP',
    title: 'Önce Almanca Öğrenin',
    subtitle: 'Ausbildung için dil hazırlığı gerekiyor: B1 hedefleyin',
    color: 'yellow',
    requirements: [
      'En az B1 Almanca (çoğu Ausbildung programı için zorunlu)',
      'Bazı programlar A2 ile başlasa da B1 hedeflenmeli',
      'Almanya\'daki Ausbildung firmasından imzalı sözleşme',
    ],
    steps: [
      'Goethe-Institut, telc veya çevrimiçi kurslarla Almanca öğrenmeye başlayın',
      'B1 sertifikası alın (Goethe-Zertifikat B1 veya telc Deutsch B1)',
      'make-it-in-germany.com üzerinden Ausbildung fırsatlarını araştırın',
      'Başvuruları gönderin ve Ausbildungsvertrag imzalayın',
      'Sözleşmeyle birlikte §16a AufenthG kapsamında vize başvurusu yapın',
    ],
    note: `Yoğun Almanca kurslarıyla B1 seviyesine 6–12 ayda ulaşmak mümkündür. Yasal asgari Ausbildung ücreti 2027'de başlayan eğitimlerde ${AUSBILDUNG_MIN_PAY_2027}; toplu sözleşmeli işyerlerinde genellikle daha yüksektir.`,
  },
  {
    id: 'FAMILY_BLUE',
    title: 'Mavi Kart veya Nitelikli Çalışan Eşine Aile Birleşimi',
    subtitle: 'Familiennachzug: A1 Almanca şartı aranmaz',
    color: 'green',
    requirements: [
      'Eşin geçerli EU Mavi Kart\'ı veya §18a, §18b, §18d, §19c kapsamında oturma izni',
      'Apostilli ve Almancaya tercüme edilmiş evlilik cüzdanı',
      'Geçim güvencesi (sponsor eşin geliri)',
      'Sağlık sigortası',
      'A1 Almanca şartı yoktur (§30 Abs. 1 Satz 3 Nr. 5 AufenthG)',
    ],
    steps: [
      'Eşin oturma izni kartının fotokopisini alın',
      'Evlilik cüzdanını apostille onaylatın',
      'Türkçe belgeleri yeminli tercümana onaylattırın',
      `Almanya Büyükelçiliği'nden randevu alarak aile birleşimi vizesi başvurusu yapın (vize ücreti ${NATIONAL_VISA_FEE})`,
    ],
    note: 'Bu izin türlerinde eşler A1 dil şartından muaftır ve Almanya\'da ayrıca çalışma izni almadan çalışabilir.',
  },
  {
    id: 'FAMILY_ADULT',
    title: 'Yetişkin Çocuk / Ebeveyn Birleşimi',
    subtitle: 'Familiennachzug §36 AufenthG: İstisnai Durumlar',
    color: 'orange',
    requirements: [
      'Almanya\'daki aile üyesinin geçerli oturma izni',
      'Ciddi insani veya sağlık gerekçesi (istisnai hardship)',
      'Aile bağını kanıtlayan belgeler (apostilli)',
      'Yeterli yaşam alanı ve gelir (sponsor)',
    ],
    steps: [
      'Almanya\'daki aile üyesinin oturma izni türünü ve süresini teyit edin',
      'İnsani gerekçelerinizi belgeleyin (sağlık raporu, bağımlılık durumu vb.)',
      'Bir göçmenlik avukatıyla çalışmanız şiddetle önerilir',
      'Almanya Büyükelçiliği\'ne randevuyla başvurun',
    ],
    note: '18 yaşın üzerindeki çocukların veya ebeveynlerin aile birleşimi §36 AufenthG kapsamında çok kısıtlıdır; genellikle yalnızca ciddi insani durumlarda onaylanır.',
  },
  {
    id: 'FAMILY_REFUGEE',
    title: 'Mülteci Statüsüne Aile Birleşimi',
    subtitle: 'Familiennachzug: Mülteci / Koruma Statüsü Sahibine',
    color: 'orange',
    requirements: [
      'Almanya\'da tanınan mültecilik (Flüchtlingsstatus) veya sübsidier koruma statüsü',
      'Aile bağını kanıtlayan belgeler (evlilik / doğum, apostilli)',
      'Tanınma kararından itibaren 3 aylık süreyi kaçırmamak (daha kolay süreç için)',
    ],
    steps: [
      'Eş / çocuğun Almanya\'daki statüsünü ve tanınma tarihini öğrenin',
      '3 aylık süre geçtiyse daha uzun ve zor bir süreç beklediğinizi bilin',
      'IOM (Uluslararası Göç Örgütü) veya bir göçmenlik avukatına danışın',
      'Almanya Büyükelçiliği\'nden randevu alarak başvurun',
    ],
    note: 'Sübsidier koruma statüsündeki kişilere aile birleşimi daha kısıtlıdır. Mülteci statüsündekiler için süreç daha erişilebilirdir. Mutlaka uzman desteği alın.',
  },
  {
    id: 'FAMILY_NO_GERMAN',
    title: 'Önce A1 Almanca Alın',
    subtitle: 'Aile Birleşimi Vizesi İçin A1 Dil Şartı Karşılanmalıdır',
    color: 'yellow',
    requirements: [
      'A1 Almanca sertifikası (Goethe veya telc)',
      'Almanya\'daki eşin davet ve sponsorluk belgesi',
      'Yeterli yaşam alanı ve gelir',
      'Apostilli evlilik cüzdanı',
    ],
    steps: [
      'Türkiye\'deki Goethe-Institut veya telc sınav merkezlerinde A1 kursuna yazılın',
      'A1 sınavını geçerek sertifikayı alın (2–4 ay)',
      'Eşinizden davet mektubu ve sponsorluk belgelerini temin edin',
      'Almanya Büyükelçiliği\'ne aile birleşimi vizesi için başvurun',
    ],
    note: 'A1 sınavı zor değildir; temel selamlaşma, sayılar ve basit cümle kalıplarını kapsar. İstisna: eşiniz AB vatandaşıysa ya da Mavi Kart, nitelikli çalışan (§18a/§18b), BT uzmanı (§19c) veya araştırmacı (§18d) izniyle Almanya\'daysa A1 aranmaz.',
  },
  {
    id: 'LIMITED_IT',
    title: 'BT Uzmanı Vizesi Potansiyeli Var: Önce İş Teklifi Alın',
    subtitle: '§19c AufenthG ve §6 BeschV kapsamında iş teklifi zorunludur',
    color: 'yellow',
    requirements: [
      'Almanya\'dan imzalı iş sözleşmesi (şu an eksik)',
      'Son 5 yılda en az 2 yıl BT deneyimi (mevcut)',
      `Yıllık brüt maaş en az ${IT_SALARY_2026} (2026) ya da toplu sözleşmeye bağlı işveren`,
      'Deneyim belgeleri (referans mektubu, eski sözleşmeler, LinkedIn)',
      'Diploma ve Almanca zorunlu değil',
    ],
    steps: [
      'LinkedIn, XING veya StepStone\'da Alman şirketlere aktif başvuru yapın',
      'GitHub, portföy veya açık kaynak projelerinizi öne çıkarın',
      'İngilizce güçlüyse Almanca şartı olmayan pozisyonları hedefleyin',
      'İş teklifi alındığında §19c AufenthG kapsamında vize başvurusu yapın',
    ],
    note: `BT uzmanı vizesinde diploma şartı yoktur. Son 7 yılda en az 3 yıl deneyim ve en az ${BLUE_CARD_REDUCED_2026} maaşla diplomasız EU Mavi Kart da mümkündür (§18g Abs. 2 AufenthG). ${PROVISIONAL_2027}`,
  },

  // ── MEVCUT SONUÇLAR ───────────────────────────────────────────────────────
  {
    id: 'BLUE_CARD',
    title: 'EU Mavi Kart',
    subtitle: 'EU Blue Card: Yüksek Vasıflı Çalışan (§18g AufenthG)',
    color: 'blue',
    requirements: [
      'Almanya\'da tanınan veya Alman diplomasına denk üniversite diploması',
      `Yıllık brüt maaş 2026'da en az ${BLUE_CARD_2026} (kıtlık meslekleri ve son 3 yılda mezun olanlar için ${BLUE_CARD_REDUCED_2026})`,
      'En az 6 ay süreli iş sözleşmesi veya bağlayıcı iş teklifi',
      'Türkiye mezunları için diplomanın anabin.kmk.org üzerinden teyidi',
      'Sağlık sigortası kanıtı',
    ],
    steps: [
      'Diplomanızın tanınırlığını anabin.kmk.org üzerinden kontrol edin',
      'Gerekiyorsa ZAB\'dan denklik belgesi (Zeugnisbewertung) alın',
      `Almanya Büyükelçiliği'ne ulusal vize başvurusu yapın (vize ücreti ${NATIONAL_VISA_FEE})`,
      'Almanya\'ya geldikten sonra Ausländerbehörde\'den Mavi Kart alın',
    ],
    note: `Kalıcı oturma izni: A1 Almancayla 27 ay, B1 ile 21 ay sonra (§18c Abs. 2 AufenthG). Eşiniz A1 şartı olmadan gelebilir ve çalışabilir. ${PROVISIONAL_2027} Yasal formüle göre 2027 eşikleri ${BLUE_CARD_2027_EXPECTED} / ${BLUE_CARD_REDUCED_2027_EXPECTED} olacak.`,
  },
  {
    id: 'FACHKRAFT_UNI',
    title: 'Fachkräftevisa',
    subtitle: 'Vasıflı Çalışan Vizesi: Üniversite Mezunu (§18b AufenthG)',
    color: 'blue',
    requirements: [
      'Almanya\'da tanınan üniversite diploması',
      'Almanya\'dan nitelikli bir iş için iş sözleşmesi (genel maaş alt sınırı yoktur)',
      'Diplomanın tanınması veya denklik belgesi (anabin / ZAB)',
      `45 yaş ve üzeri ilk başvuruda yıllık brüt en az ${AGE45_SALARY_2026} (2026) veya yeterli emeklilik güvencesi`,
    ],
    steps: [
      'Diplomanızı anabin.kmk.org üzerinden kontrol edin',
      'İşvereninizden imzalı iş sözleşmesini temin edin',
      `Almanya Büyükelçiliği'ne §18b AufenthG kapsamında başvurun (vize ücreti ${NATIONAL_VISA_FEE})`,
      'Almanya\'ya geldikten sonra Aufenthaltstitel için Ausländerbehörde\'ye gidin',
    ],
    note: '2024\'ten beri vasıflı çalışanlar yalnızca eğitim aldıkları alanla sınırlı kalmadan her nitelikli işte çalışabilir.',
  },
  {
    id: 'FACHKRAFT_VOC',
    title: 'Fachkräftevisa',
    subtitle: 'Vasıflı Çalışan Vizesi: Mesleki Eğitim (§18a AufenthG)',
    color: 'blue',
    requirements: [
      'Almanya\'da tanınan mesleki eğitim sertifikası (IHK, HWK vb.)',
      'Almanya\'dan nitelikli bir iş için iş sözleşmesi',
      'Sertifikanın tanınması için ilgili kurum onayı',
      `45 yaş ve üzeri ilk başvuruda yıllık brüt en az ${AGE45_SALARY_2026} (2026) veya yeterli emeklilik güvencesi`,
    ],
    steps: [
      'Mesleki sertifikanızın tanınırlığını anerkennung-in-deutschland.de\'den kontrol edin',
      'Tanınma başvurusu için belgeleri hazırlayın',
      'İşvereninizden iş sözleşmesini temin edin',
      `Almanya Büyükelçiliği'ne §18a AufenthG kapsamında başvurun (vize ücreti ${NATIONAL_VISA_FEE})`,
    ],
  },
  {
    id: 'IT_SPECIALIST',
    title: 'BT Uzmanı Vizesi',
    subtitle: 'IT Specialist: Diploma Şartı Yok (§19c AufenthG, §6 BeschV)',
    color: 'blue',
    requirements: [
      'BT alanında Almanya\'dan iş sözleşmesi',
      'Son 5 yılda en az 2 yıl BT deneyimi (yazılım, siber güvenlik, veri vb.)',
      `Yıllık brüt maaş en az ${IT_SALARY_2026} (2026) ya da toplu sözleşmeye bağlı işveren`,
      'Diploma ve Almanca zorunlu değil; deneyim belgesi yeterlidir',
    ],
    steps: [
      'İşvereninizle iş sözleşmesi imzalayın',
      'Deneyim belgelerini hazırlayın (referans mektupları, eski sözleşmeler)',
      `Almanya Büyükelçiliği'ne §19c AufenthG kapsamında başvurun (vize ücreti ${NATIONAL_VISA_FEE})`,
    ],
    note: `Son 7 yılda en az 3 yıl BT deneyimi ve en az ${BLUE_CARD_REDUCED_2026} maaşla diplomasız EU Mavi Kart da alınabilir (§18g Abs. 2 AufenthG). ${PROVISIONAL_2027}`,
  },
  {
    id: 'CHANCENKARTE',
    title: 'Chancenkarte',
    subtitle: 'Fırsat Kartı: Puan Sistemli İş Arama (§20a AufenthG)',
    color: 'yellow',
    requirements: [
      'Kendi ülkenizde devletçe tanınan üniversite diploması veya en az 2 yıllık meslek eğitimi',
      'Asgari dil şartı: Almanca A1 veya İngilizce B2',
      'En az 6 puan (kısmi tanınma, deneyim, Almanca, yaş, İngilizce C1, Almanya\'da önceki kalış, kıtlık mesleği, partner)',
      `Geçim güvencesi: aylık en az ${CHANCENKARTE_FUNDS_2026} (2026; ör. bloke hesap)`,
      'Sağlık sigortası',
    ],
    steps: [
      'Puanınızı make-it-in-germany.com üzerindeki Chancenkarte testiyle kontrol edin',
      'Diplomanızın veya meslek eğitiminizin devletçe tanındığını belgeleyin (anabin)',
      'Geçim güvencesi için bloke hesap açın',
      `Ulusal vize olarak başvurun (vize ücreti ${NATIONAL_VISA_FEE})`,
      'Almanya\'da 1 yıl içinde iş bularak çalışma iznine geçin',
    ],
    note: `Kart en fazla 1 yıl geçerlidir; bu sürede haftada 20 saate kadar çalışabilir ve işverende 2 haftaya kadar deneme çalışması yapabilirsiniz. Belirli şartlarla 2 yıla kadar uzatılabilir (Folge-Chancenkarte). Geçim güvencesinin 2027 tutarı yayımlandığında güncellenecek.`,
  },
  {
    id: 'JOB_SEEKER',
    title: 'Chancenkarte (Puansız Fachkraft Yolu)',
    subtitle: 'Tanınmış Diplomayla Fırsat Kartı: §20a Abs. 1 Nr. 1 AufenthG',
    color: 'yellow',
    requirements: [
      'Almanya\'da tam tanınan üniversite diploması (anabin H+ ve eşdeğer bölüm ya da ZAB belgesi)',
      'Puan ve dil şartı yoktur',
      `Geçim güvencesi: aylık en az ${CHANCENKARTE_FUNDS_2026} (2026; ör. bloke hesap)`,
      'Sağlık sigortası',
    ],
    steps: [
      'Diplomanızın tanınırlığını anabin.kmk.org veya ZAB üzerinden belgeleyin',
      'Geçim güvencesi için bloke hesap açın',
      `Ulusal vize olarak Chancenkarte başvurusu yapın (vize ücreti ${NATIONAL_VISA_FEE})`,
      '1 yıl içinde iş bularak Fachkräftevisa veya Mavi Kart\'a geçiş yapın',
    ],
    note: 'Eski 6 aylık iş arama vizesi (§20 AufenthG) Haziran 2024\'ten beri yurt dışından başvurular için Chancenkarte ile değiştirildi. Kart süresince haftada 20 saate kadar çalışabilirsiniz.',
  },
  {
    id: 'JOB_SEEKER_VOC',
    title: 'Chancenkarte (Puansız Fachkraft Yolu)',
    subtitle: 'Tanınmış Mesleki Eğitimle Fırsat Kartı: §20a Abs. 1 Nr. 1 AufenthG',
    color: 'yellow',
    requirements: [
      'Almanya\'da tam tanınan mesleki eğitim sertifikası',
      'Puan ve dil şartı yoktur',
      `Geçim güvencesi: aylık en az ${CHANCENKARTE_FUNDS_2026} (2026; ör. bloke hesap)`,
      'Sağlık sigortası',
    ],
    steps: [
      'Mesleki sertifikanızın tanınırlığını anerkennung-in-deutschland.de ile teyit edin',
      'Geçim güvencesi için bloke hesap açın',
      `Ulusal vize olarak Chancenkarte başvurusu yapın (vize ücreti ${NATIONAL_VISA_FEE})`,
      'Almanya\'da iş bularak Fachkräftevisa\'ya (§18a) geçiş yapın',
    ],
  },
  {
    id: 'STUDENT',
    title: 'Öğrenci Vizesi',
    subtitle: 'Studienvisum: Üniversite Öğrencileri (§16b AufenthG)',
    color: 'green',
    requirements: [
      'Almanya\'daki üniversiteden kabul mektubu',
      `Bloke hesap: 2026'da ${BLOCKED_ACCOUNT_2026}`,
      'Sağlık sigortası',
      'Almanca veya İngilizce dil yeterliliği (programa göre)',
    ],
    steps: [
      'Almanya\'da üniversiteye başvurun (uni-assist.de veya doğrudan)',
      'Kabul mektubunu alın',
      'Yetkili bir sağlayıcı üzerinden bloke hesap açın',
      `Almanya Büyükelçiliği'ne başvurun (vize ücreti ${NATIONAL_VISA_FEE})`,
    ],
    note: 'Öğrenciyken yılda 140 tam veya 280 yarım gün çalışabilirsiniz. Mezuniyet sonrası 18 aya kadar iş arama izniyle (§20 AufenthG) Almanya\'da kalabilir, iş bulursanız Mavi Kart veya Fachkräftevisa\'ya geçebilirsiniz.',
  },
  {
    id: 'AUSBILDUNG',
    title: 'Ausbildung Vizesi',
    subtitle: 'Ausbildungsvisum: Mesleki Eğitim (§16a AufenthG)',
    color: 'green',
    requirements: [
      'Almanya\'dan Ausbildungsvertrag (eğitim sözleşmesi)',
      'En az B1 Almanca dil seviyesi (çoğu program için)',
      'Sağlık sigortası',
    ],
    steps: [
      'make-it-in-germany.com üzerinden Ausbildung fırsatlarını araştırın',
      'Firmalardan eğitim sözleşmesi temin edin',
      'Almanca dil sertifikası alın (Goethe veya telc B1)',
      `Almanya Büyükelçiliği'ne §16a AufenthG kapsamında başvurun (vize ücreti ${NATIONAL_VISA_FEE})`,
    ],
    note: `Sözleşmeniz yoksa önce make-it-in-germany.com veya ausbildung.de üzerinden başvurun. Yasal asgari Ausbildung ücreti 2027'de başlayan eğitimlerde ${AUSBILDUNG_MIN_PAY_2027}. Bitirince doğrudan Fachkräftevisa'ya geçiş yapılabilir.`,
  },
  {
    id: 'FAMILY',
    title: 'Aile Birleşimi Vizesi',
    subtitle: "Familiennachzug: Almanya'daki Aileye Katılım",
    color: 'green',
    requirements: [
      'Almanya\'da geçerli oturma izni olan eş veya ebeveyn',
      'Yeterli yaşam alanı ve gelir (sponsor)',
      'Eşler için temel Almanca (A1) dil bilgisi (bazı istisnalar geçerlidir)',
      'Apostilli evlilik cüzdanı veya doğum belgesi',
    ],
    steps: [
      'Almanya\'daki yakınınızın oturma izni türünü teyit edin',
      'Gerekiyorsa A1 Almanca sertifikası alın (Goethe veya telc)',
      'Apostilli belgeleri hazırlayın ve Almancaya tercüme ettirin',
      `Almanya Büyükelçiliği'ne randevu alarak başvurun (vize ücreti ${NATIONAL_VISA_FEE})`,
    ],
  },
  {
    id: 'RESEARCH',
    title: 'Araştırma Vizesi',
    subtitle: 'Forschungsvisum: Araştırmacılar ve Doktora Öğrencileri (§18d AufenthG)',
    color: 'green',
    requirements: [
      'Almanya\'daki araştırma kurumuyla hosting anlaşması (Aufnahmevereinbarung)',
      'Üniversite veya doktora diploması',
      'Yeterli finansal destek (burs veya maaş)',
    ],
    steps: [
      'Almanya\'daki üniversite veya araştırma enstitüsüyle iletişime geçin',
      'Hosting anlaşmasını imzalayın',
      'Almanya Büyükelçiliği\'ne §18d AufenthG kapsamında başvurun',
    ],
    note: 'DAAD bursu veya Humboldt Vakfı bursları araştırmacılar için güçlü finansman kaynağıdır. Doktora öğrencileri çoğunlukla araştırmacı statüsünde değerlendirilir.',
  },
  {
    id: 'SELF_EMPLOY',
    title: 'Serbest Meslek Vizesi',
    subtitle: 'Selbstständigenvisum: Girişimci / Şirket Kurucusu (§21 AufenthG)',
    color: 'orange',
    requirements: [
      'Detaylı iş planı (Businessplan)',
      'Sermaye veya finansal güvence',
      'Almanya ekonomisine katkı ve ekonomik gereklilik kanıtı',
      'Mesleki yeterlilik (ilgili sektöre göre değişir)',
    ],
    steps: [
      'Detaylı iş planı hazırlayın (Almanca tercih edilir)',
      'Finansal kanıt belgelerini toplayın',
      'Gerekiyorsa Almanya\'daki ilgili ticaret odasıyla (IHK/HWK) iletişime geçin',
      'Almanya Büyükelçiliği\'ne §21 AufenthG kapsamında başvurun',
    ],
    note: 'Değerlendirme subjektiftir ve bireyden bireye farklılık gösterir. Profesyonel danışmanlık almanız önerilir.',
  },
  {
    id: 'LIMITED',
    title: 'Kısıtlı Seçenekler',
    subtitle: 'Mevcut profille doğrudan vize almak zordur',
    color: 'red',
    requirements: [
      'Tanınmış diploma veya mesleki sertifika ya da kendi ülkenizde devletçe tanınan en az 2 yıllık meslek eğitimi gerekir',
      'İş teklifi olmadan başvuru neredeyse mümkün değildir',
    ],
    steps: [
      'Eğitim durumunuzu güçlendirin: diploma veya mesleki sertifika edinin',
      'Almanca öğrenerek Ausbildung başvurusunu değerlendirin',
      'make-it-in-germany.com adresinden kapsamlı rehber okuyun',
      'Bir göçmenlik danışmanıyla görüşün',
    ],
    note: 'Almanca öğrenerek (B1) Ausbildung başvurusu, uzun vadede en erişilebilir seçenek olabilir. BT deneyiminiz varsa iş teklifi alarak §19c kapsamında başvurabilirsiniz.',
  },
];
