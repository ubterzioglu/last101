import { createMetadata } from '@/lib/seo/metadata';
import { BreadcrumbJsonLd, FaqJsonLd, WebPageJsonLd } from '@/components/seo/JsonLd';
import { ToolHero } from '@/components/tools/ToolHero';
import { ToolInfoBand } from '@/components/tools/ToolInfoBand';
import { ToolFaq } from '@/components/tools/ToolFaq';
import VizeClient from './VizeClient';
import { SITE_URL } from '@/lib/utils/constants';

export const metadata = createMetadata({
  title: 'Almanya Vize Seçim Aracı: Sana Uygun Vize Türünü Bul',
  description: 'Hangi Almanya vizesine başvurman gerektiğini dallanan kısa sorularla öğren: EU Mavi Kart, Fachkräftevisa, Chancenkarte, BT uzmanı vizesi ve daha fazlası.',
  path: '/vize-secim',
});

const FAQ_ITEMS = [
  {
    question: 'Almanya vize seçim aracı nasıl çalışır?',
    answer:
      'Dallanan kısa sorularla amacını, eğitim durumunu, iş teklifin olup olmadığını ve maaş beklentini ölçer; ardından sana en uygun Almanya çalışma izni veya vize türünü (EU Mavi Kart, Fachkräftevisa, Chancenkarte, BT uzmanı vizesi vb.) önerir. İlk 3 soru girişsiz açıktır; sonucu görmek için ücretsiz giriş yeterlidir. Yanıtların sunucumuza gönderilmez.',
  },
  {
    question: 'EU Mavi Kart (Blaue Karte EU) kimler için uygulanabilir?',
    answer:
      'EU Mavi Kart, Almanya\'da tanınan bir üniversite diplomasına sahip ve Almanya\'da iş teklifi bulunan yabancı uyruklu nitelikli çalışanlar için tasarlanmıştır. 2026\'da yıllık brüt maaş eşiği genel meslekler için 50.700 Euro; mühendislik, BT, tıp gibi kıtlık meslekleri ve son üç yılda mezun olanlar için 45.934,20 Euro\'dur. 2027 eşikleri henüz duyurulmadı. Mavi Kart, B1 Almanca ile 21 ay, aksi halde 27 ay sonra kalıcı oturma iznine (Niederlassungserlaubnis) başvuru hakkı tanır.',
  },
  {
    question: 'Chancenkarte (Fırsat Kartı) nedir, kimler başvurabilir?',
    answer:
      'Chancenkarte, 2024\'te yürürlüğe giren ve iş teklifi olmaksızın Almanya\'ya gelerek iş aramana olanak tanıyan puanlı bir vize türüdür. Diploman Almanya\'da tam denk sayılıyorsa puan gerekmez. Aksi halde alındığı ülkede devletçe tanınan en az iki yıllık meslek eğitimi veya üniversite diploması, en az A1 Almanca ya da B2 İngilizce ve puan sisteminden en az 6 puan gerekir; puanlar dil bilgisi, deneyim, yaş ve Almanya bağlantısı gibi kriterlerden gelir. Bir yıl süreyle Almanya\'da iş arayabilir, bu süre içinde haftada 20 saate kadar çalışabilirsin.',
  },
  {
    question: 'Almanya çalışma vizesi için hangi belgeler gerekir?',
    answer:
      'Temel belgeler şunlardır: geçerli pasaport, biyometrik fotoğraf, doldurulmuş vize başvuru formu, Almanya\'da tanınan diploma veya mesleki yeterlilik belgesi, iş sözleşmesi veya ön iş teklifi mektubu (EU Mavi Kart ve Fachkräftevisa için zorunlu), özgeçmiş ve bazı vize türleri için Almanca ya da İngilizce dil sertifikası. Tüm belgeler güncel koşullar için Almanya Dışişleri Bakanlığı\'nın (Auswärtiges Amt) resmi sitesinden teyit edilmelidir.',
  },
];

const INTRO =
  'Hangi Almanya vizesine başvurman gerektiğini dallanan kısa sorularla öğren: EU Mavi Kart, Fachkräftevisa, Chancenkarte, BT uzmanı vizesi ve daha fazlası.';

const STATS = [
  { value: '8', label: 'amaç kategorisi' },
  { value: '12+', label: 'vize sonucu' },
];

const HOW_IT_WORKS = [
  'Almanya\'ya gitme amacını seç; sonraki sorular bu seçime göre dallanır.',
  'İlk 3 soruyu girişsiz yanıtla; devam etmek ve sonucu görmek için ücretsiz giriş yap.',
  'Sonuçta önerilen vize türünü, temel şartları ve sonraki adımları gör.',
  'Kesin karar için resmî kaynakları ve gerekirse bir göç danışmanını kullan (AufenthG, Fachkräfteeinwanderungsgesetz).',
];

const WHY =
  "Almanya'ya göç etmek isteyenler için en büyük belirsizliklerden biri hangi vize türüne başvurmaları gerektiğidir. EU Mavi Kart, Fachkräftevisa, Chancenkarte, BT Uzmanı Vizesi, Ausbildung, Serbest Meslek, Dil Kursu… Her birinin farklı şartları ve süreçleri var. Bu araç, eğitim durumu, iş teklifi, maaş, deneyim ve hedef gibi temel değişkenleri sorarak sana en uygun vize yolunu belirler ve ne yapman gerektiğini adım adım açıklar.";

export default function VizeSecimPage() {
  const pageUrl = new URL('/vize-secim', SITE_URL).toString();

  return (
    <>
      <WebPageJsonLd
        title="Almanya Vize Seçim Aracı"
        description="Hangi Almanya vizesine başvurman gerektiğini 10-13 soruyla öğren: EU Mavi Kart, Fachkräftevisa, Chancenkarte, BT Uzmanı Vizesi ve daha fazlası."
        url={pageUrl}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Ana Sayfa', url: new URL('/', SITE_URL).toString() },
          { name: 'Almanya Vize Seçim Aracı', url: pageUrl },
        ]}
      />
      <FaqJsonLd items={FAQ_ITEMS} />
      <ToolHero
        title="Almanya Vize Seçim Aracı"
        intro={INTRO}
        stats={STATS}
        howItWorks={HOW_IT_WORKS}
      />
      <VizeClient />
      <ToolInfoBand why={WHY} />
      <ToolFaq name="vize-secim-sss" items={FAQ_ITEMS} />
    </>
  );
}
