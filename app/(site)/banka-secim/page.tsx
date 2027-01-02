import { createMetadata } from '@/lib/seo/metadata';
import { BreadcrumbJsonLd, FaqJsonLd, WebPageJsonLd } from '@/components/seo/JsonLd';
import { ToolHero } from '@/components/tools/ToolHero';
import { ToolInfoBand } from '@/components/tools/ToolInfoBand';
import { ToolFaq } from '@/components/tools/ToolFaq';
import BankaClient from './BankaClient';
import { BANKS, QUESTIONS } from './data';
import { SITE_URL } from '@/lib/utils/constants';

export const metadata = createMetadata({
  title: "Almanya'da Banka Seçimi: Sana Uygun Hesap Türünü Bul",
  description: 'Almanya için sana en uygun bankayı 20 soruda bul: dijital banka, direkt banka, şubeli yerel banka veya yatırım odaklı seçenekler.',
  path: '/banka-secim',
});

const FAQ_ITEMS = [
  {
    question: 'Almanya banka seçim aracı nasıl çalışır?',
    answer:
      '20 kısa soruyla bankacılık alışkanlıklarını (dijital kullanım, şube ihtiyacı, yatırım, ücret hassasiyeti) ölçer ve sana en uygun üç bankayı gerekçeleriyle önerir. İlk 3 soru girişsiz açıktır; sonucu görmek için ücretsiz giriş yeterlidir. Kişisel veya finansal veri istemez, yanıtların sunucumuza gönderilmez.',
  },
  {
    question: 'Almanya’da yeni gelenler için hangi banka türü uygun?',
    answer:
      'Almanca’ya yeni başlayan ve hızlı hesap açmak isteyenler için genellikle dijital/direkt bankalar (örneğin tamamen çevrimiçi başvuru imkânı sunanlar) pratiktir. Şubede yüz yüze hizmet ve nakit işlem ihtiyacı yüksekse yerel bankalar (Sparkasse, Volksbank) daha uygundur.',
  },
  {
    question: 'Almanya’da banka hesabı açmak için hangi belgeler gerekir?',
    answer:
      'Genellikle kimlik/pasaport, Almanya’daki adresin ve bazı bankalarda vergi numarası (Steuer-ID) gerekir; bazı bankalar adres kaydını (Anmeldung) da ister. Dijital bankalar kimliği video veya eID ile doğrular. Adres kaydın henüz yoksa tüketicilere hesap sunan her banka yasal olarak Basiskonto açmak zorundadır: geçerli kimlik ve bir posta adresi yeterlidir (§31 ZKG, BaFin).',
  },
  {
    question: 'Bu araç ücretli mi ve banka tavsiyesi mi veriyor?',
    answer:
      'Araç tamamen ücretsizdir ve bağımsızdır; belirli bir bankayı satmaz. Yalnızca ihtiyaçlarınıza göre hangi banka türünün size uyabileceğini yönlendirir. Nihai kararı vermeden önce bankaların güncel koşullarını kontrol etmeniz önerilir.',
  },
];

const INTRO =
  'Almanya için sana en uygun bankayı 20 soruda bul: dijital banka, direkt banka, şubeli yerel banka veya yatırım odaklı seçenekler.';

const STATS = [
  { value: String(QUESTIONS.length), label: 'soru' },
  { value: String(BANKS.length), label: 'banka' },
  { value: '3', label: 'öneri' },
];

const HOW_IT_WORKS = [
  'Bankacılık alışkanlıklarınla ilgili 20 kısa soruyu yanıtla; ilk 3 soru girişsiz açık.',
  'Devam etmek ve sonucu görmek için ücretsiz giriş yap.',
  'Sana en uygun üç bankayı uygunluk skoru ve gerekçeleriyle gör.',
  'Karar vermeden önce ücretleri, kart koşullarını ve şube erişimini bankanın güncel şartlarından kontrol et.',
];

const WHY =
  "Almanya'da banka seçmek göründüğü kadar basit değil. N26, Revolut gibi tam dijital bankalar; DKB, ING gibi direkt bankalar; Sparkasse, Volksbank gibi şubeli yerel bankalar; Trade Republic gibi yatırım odaklı platformlar… Hangisinin sana uygun olduğu, günlük alışkanlıklarına, yatırım ihtiyacına, şube gereksinimlerine ve expat statüne göre değişir. Bu araç, 20 kısa soruyla profilini çıkarır ve sana en uygun banka kategorisini somut gerekçelerle önerir.";

export default function BankaSecimPage() {
  const pageUrl = new URL('/banka-secim', SITE_URL).toString();

  return (
    <>
      <WebPageJsonLd
        title="Banka Seçim Aracı"
        description="Almanya için sana en uygun bankayı 20 soruda bul: dijital banka, direkt banka, şubeli yerel banka veya yatırım odaklı seçenekler."
        url={pageUrl}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Ana Sayfa', url: new URL('/', SITE_URL).toString() },
          { name: 'Banka Seçim Aracı', url: pageUrl },
        ]}
      />
      <FaqJsonLd items={FAQ_ITEMS} />
      <ToolHero
        title="Banka Seçim Aracı"
        intro={INTRO}
        stats={STATS}
        howItWorks={HOW_IT_WORKS}
      />
      <BankaClient />
      <ToolInfoBand why={WHY} />
      <ToolFaq name="banka-secim-sss" items={FAQ_ITEMS} />
    </>
  );
}
