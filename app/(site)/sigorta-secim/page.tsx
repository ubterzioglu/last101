import { createMetadata } from '@/lib/seo/metadata';
import { BreadcrumbJsonLd, FaqJsonLd, WebPageJsonLd } from '@/components/seo/JsonLd';
import { ToolHero } from '@/components/tools/ToolHero';
import { ToolInfoBand } from '@/components/tools/ToolInfoBand';
import { ToolFaq } from '@/components/tools/ToolFaq';
import SigortaClient from './SigortaClient';
import { INSURANCE_TYPES, QUESTIONS } from './data';
import { SITE_URL } from '@/lib/utils/constants';

export const metadata = createMetadata({
  title: "Almanya'da Hangi Sigortalar Gerekli? Sigorta Seçim Aracı",
  description: 'Almanya\'da hangi sigortaya önce ihtiyacın olduğunu 20 soruda öğren: yüksek öncelikli, durumuna bağlı ve opsiyonel sigortalar.',
  path: '/sigorta-secim',
});

const FAQ_ITEMS = [
  {
    question: 'Almanya sigorta seçim aracı nasıl çalışır?',
    answer:
      '20 kısa soruyla yaşam durumunu (medeni hal, çocuk, araba, kira vb.) ve risk önceliklerini ölçer; ardından sigortaları "Yüksek öncelikli", "Durumuna bağlı" ve "Opsiyonel" olarak gruplar. İlk 3 soru girişsiz açıktır; sonucu görmek için ücretsiz giriş yeterlidir. Araç ücretsizdir ve yanıtların sunucumuza gönderilmez.',
  },
  {
    question: 'Almanya\'da zorunlu sigortalar hangileri?',
    answer:
      'Almanya\'da yasal olarak zorunlu olan tek sigorta türü sağlık sigortasıdır (Krankenversicherung); çalışanlar işverenle yarı yarıya paylaşılan katkıyla devlet sağlık kasasına (GKV) kaydolmak zorundadır. Araç sahipleri için trafik sorumluluk sigortası (Kfz-Haftpflicht) da kanunen zorunludur. Bunların dışındaki sigortalar zorunlu olmamakla birlikte kişisel duruma göre kuvvetle tavsiye edilebilir.',
  },
  {
    question: 'Almanya\'ya yeni gelen biri önce hangi sigortayı almalı?',
    answer:
      'İlk yapılacak iş sağlık sigortası kaydıdır; işe başlamadan veya Anmeldung\'dan kısa süre sonra tamamlanması gerekir. İkinci öncelik kişisel sorumluluk sigortasıdır (Haftpflichtversicherung); çok düşük primle günlük hayattaki büyük riskleri karşılar ve neredeyse herkes için önerilir. Kiracıysanız ev eşyası sigortası (Hausratversicherung) da erken alınması gereken sigortalar arasındadır.',
  },
  {
    question: 'Bu araç belirli bir sigorta şirketini mi öneriyor, ücretli mi?',
    answer:
      'Araç tamamen bağımsız ve ücretsizdir; belirli bir sigorta şirketini veya ürününü satmaz, komisyon almaz. Yalnızca yaşam koşullarınıza göre hangi sigorta türlerinin öncelikli olduğunu gösterir. Seçtiğiniz ürünü satın almadan önce güncel fiyat ve koşulları sigorta sağlayıcılarından bizzat teyit etmeniz önerilir.',
  },
];

const INTRO = 'Almanya\'da hangi sigortaya önce ihtiyacın olduğunu 20 soruda öğren.';

const STATS = [
  { value: String(QUESTIONS.length), label: 'soru' },
  { value: String(Object.keys(INSURANCE_TYPES).length), label: 'sigorta türü' },
  { value: '3', label: 'öncelik grubu' },
];

const HOW_IT_WORKS = [
  'Yaşam durumunla ilgili 20 kısa soruyu yanıtla; ilk 3 soru girişsiz açık.',
  'Devam etmek ve sonucu görmek için ücretsiz giriş yap.',
  'Sigortaları yüksek öncelikli, durumuna bağlı ve opsiyonel olarak gruplanmış gör.',
  'Sözleşme öncesi kapsamı ve şartları sigorta sağlayıcısıyla teyit et.',
];

const WHY =
  "Almanya'da yaşamak, doğru sigortaları seçmeyi neredeyse zorunlu kılar. Sağlık sigortası yasal olarak zorunlu, ancak bunun yanı sıra kira sigortası, kişisel sorumluluk sigortası (Haftpflicht), araç sigortası, iş göremezlik sigortası ve daha pek çok seçenek var. Hangilerini almanın şart, hangilerinin tavsiye edilebilir, hangilerinin opsiyonel olduğu ise yaşam durumuna ve önceliklerine göre değişir. Bu araç, birkaç soruyla senin için önemli olan sigortaları öncelik sırasıyla listeler.";

export default function SigortaSecimPage() {
  const pageUrl = new URL('/sigorta-secim', SITE_URL).toString();

  return (
    <>
      <WebPageJsonLd
        title="Sigorta Seçim Aracı"
        description="Almanya'da hangi sigortaya önce ihtiyacın olduğunu 20 soruda öğren: yüksek öncelikli, durumuna bağlı ve opsiyonel sigortalar."
        url={pageUrl}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Ana Sayfa', url: new URL('/', SITE_URL).toString() },
          { name: 'Sigorta Seçim Aracı', url: pageUrl },
        ]}
      />
      <FaqJsonLd items={FAQ_ITEMS} />
      <ToolHero
        title="Sigorta Seçim Aracı"
        intro={INTRO}
        stats={STATS}
        howItWorks={HOW_IT_WORKS}
      />
      <SigortaClient />
      <ToolInfoBand why={WHY} />
      <ToolFaq name="sigorta-secim-sss" items={FAQ_ITEMS} />
    </>
  );
}
