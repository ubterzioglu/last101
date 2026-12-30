import { BreadcrumbJsonLd, FaqJsonLd, WebPageJsonLd } from '@/components/seo/JsonLd';
import { ToolFaq } from '@/components/tools/ToolFaq';
import { ToolAccessGate } from '@/components/tools/ToolIntroPanel';
import { ToolHero } from '@/components/tools/ToolHero';
import { ToolInfoBand } from '@/components/tools/ToolInfoBand';
import { createMetadata } from '@/lib/seo/metadata';
import { SITE_URL } from '@/lib/utils/constants';
import VatandaslikTestiClient from './VatandaslikTestiClient';

const DESCRIPTION =
  'Almanya vatandaşlık testi (Einbürgerungstest) için ücretsiz deneme sınavı: 33 soruluk gerçek formatta pratik yap, eyalet sorularını çalış ve skorunu gör.';

export const metadata = createMetadata({
  title: 'Almanya Vatandaşlık Testi Denemesi (Einbürgerungstest)',
  description: DESCRIPTION,
  path: '/vatandaslik-testi',
});

const FAQ_ITEMS = [
  {
    question: 'Almanya vatandaşlık testi deneme sınavı nasıl çalışır?',
    answer:
      'Deneme sınavı, gerçek Einbürgerungstest (vatandaşlık testi) formatını yansıtır: 33 çoktan seçmeli soru sunulur, her soruda 4 seçenek bulunur ve yalnızca 1 doğru cevap vardır. Sınav tamamlandığında kaç soruyu doğru yanıtladığınız ve hangi sorularda hata yaptığınız gösterilir. Böylece eksik konularınızı tespit ederek gerçek sınava daha hazırlıklı girebilirsiniz.',
  },
  {
    question: 'Gerçek Einbürgerungstest\'te kaç soru var ve kaç doğru gerekir?',
    answer:
      'Gerçek Einbürgerungstest 33 sorudan oluşur; bunların 30 tanesi Almanya genelini kapsayan ortak sorular, 3 tanesi ise başvuruyu yaptığınız eyalete özgü sorulardır. Sınavı geçmek için en az 17 soruyu doğru yanıtlamanız gerekir; bu da yaklaşık %51 başarı oranına karşılık gelir.',
  },
  {
    question: 'Vatandaşlık testi hangi konuları kapsar?',
    answer:
      'Sınav üç ana başlık altında sorular içerir: Almanya\'nın demokratik düzeni, temel haklar ve anayasa (Grundgesetz); Almanya\'nın tarihi ve toplumsal yapısı; ve başvurduğunuz federal eyalete ait yerel tarih, kültür ve siyaset. Sorular Almanca olup günlük hayatta kullanılan sade bir dil düzeyindedir.',
  },
  {
    question: 'Bu deneme sınavı ücretsiz mi ve resmî bağlantısı var mı?',
    answer:
      'Deneme sınavı tamamen ücretsizdir. Resmî sınav soruları Almanya Federal Göç ve Mülteciler Ofisi (BAMF) tarafından yayımlanmakta olup soru havuzu kamuya açıktır. Bu araç, BAMF\'ın yayımladığı soru havuzunu baz alarak bağımsız bir pratik ortamı sunar; resmî sınavla veya herhangi bir devlet kurumuyla doğrudan bağlantısı yoktur.',
  },
];


const HOW_IT_WORKS = [
  'Çalışma modunu seç: tüm sorular, eyalet soruları veya 33 soruluk gerçek deneme.',
  'Her soruda dört seçenekten tek doğru cevabı işaretle.',
  'Sonunda doğru sayını ve 17 doğruluk geçme eşiğine göre durumunu gör. Yanıtların saklanmaz.',
];

const WHY_TEXT =
  "Almanya vatandaşlığı için başvuru yapacaksanız Einbürgerungstest'i geçmek zorundasınız. Sınav, Bundesamt für Migration und Flüchtlinge (BAMF) tarafından hazırlanan 310 soruluk havuzdan rastgele seçilen 33 sorudan oluşur ve en az 17 doğru yanıt gereklidir. Bu araç, resmi soru havuzunu kullanarak gerçek sınav formatında pratik yapmanızı sağlar. Tüm sorular, eyalet sorularıyla ya da gerçek sınav simülasyonuyla çalışabilirsiniz; anlık geri bildirim ve sonuç özeti ile hangi konuları pekiştirmeniz gerektiğini hızla görebilirsiniz.";

const HERO_STATS = [
  { value: '33', label: 'soru (gerçek deneme)' },
  { value: '17', label: 'doğru ile geçer' },
  { value: '60 dk', label: 'sınav süresi' },
];

export default function VatandaslikTestiPage() {
  const pageUrl = new URL('/vatandaslik-testi', SITE_URL).toString();

  return (
    <>
      <WebPageJsonLd title="Almanya Vatandaşlık Testi Denemesi" description={DESCRIPTION} url={pageUrl} />
      <BreadcrumbJsonLd
        items={[
          { name: 'Ana Sayfa', url: new URL('/', SITE_URL).toString() },
          { name: 'Almanya Vatandaşlık Testi', url: pageUrl },
        ]}
      />
      <FaqJsonLd items={FAQ_ITEMS} />
      <ToolHero
        eyebrow="Hazırlık ve Yerleşim"
        title="Almanya Vatandaşlık Testi"
        intro={DESCRIPTION}
        stats={HERO_STATS}
        howItWorks={HOW_IT_WORKS}
      />
      <ToolAccessGate
        intro={{
          title: 'Almanya Vatandaşlık Testi',
          description:
            'Gerçek Einbürgerungstest formatında 33 soruluk deneme sınavı: her soruda 4 seçenek ve tek doğru cevap. Süre tut, skorunu gör ve eksik konularını tespit et.',
          highlights: [
            'BAMF soru havuzunu temel alan bağımsız bir pratik ortamı sunar.',
            'Almanya\'nın demokratik düzeni, tarihi, toplumsal yapısı ve eyalet bilgisi sorularını kapsar.',
            'Sınav sonunda doğru sayını ve geçme eşiğine (en az 17 doğru) göre durumunu gösterir.',
          ],
          toolPath: '/vatandaslik-testi',
        }}
      >
        <VatandaslikTestiClient />
      </ToolAccessGate>
      <ToolInfoBand why={WHY_TEXT} />
      <ToolFaq name="vatandaslik-testi-sss" items={FAQ_ITEMS} />
    </>
  );
}
