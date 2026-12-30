import { createMetadata } from '@/lib/seo/metadata';
import { ArrowLink } from '@/components/site/ArrowLink';
import { DarkBand } from '@/components/site/DarkBand';
import { PageHead } from '@/components/site/PageHead';
import { PhotoCard } from '@/components/site/PhotoCard';
import { SectionHeader } from '@/components/site/SectionHeader';
import { ServiceGrid, type ServiceGroup } from '@/components/site/ServiceGrid';
import { StepList, type StepItem } from '@/components/site/StepList';
import type { ServiceItem } from '@/components/site/ServiceTile';
import { BreadcrumbJsonLd } from '@/components/seo/JsonLd';
import { Button } from '@/components/ui/Button';
import { Section } from '@/components/ui/Section';
import { TOOL_ACCESS_LABELS, getToolEntry } from '@/lib/tools/registry';

const PATH = '/kariyer';

export const metadata = createMetadata({
  title: "Almanya'da Kariyer: Maaş, İş Arama ve Meslek Rotası Araçları",
  description:
    "Almanya'da iş arıyor veya maaş teklifini değerlendiriyorsan: brütten nete maaş hesabı, StepStone karşılaştırması, iş bulma olasılığı, işe alım firmaları ve iş arama adımları.",
  path: PATH,
});

interface CareerGroupConfig {
  title: string;
  tone: ServiceGroup['tone'];
  slugs: readonly string[];
}

/** Registry slugs of the career tools, grouped by the question they answer. */
const CAREER_TOOL_GROUPS: readonly CareerGroupConfig[] = [
  {
    title: 'Maaşını değerlendir',
    tone: 'green',
    slugs: ['maas-hesaplama', 'stepstone-karsilastirma', 'almanya-maas-beklentisi'],
  },
  {
    title: 'İşini ve rotanı bul',
    tone: 'blue',
    slugs: ['almanyada-is-bulma-olasiligi', 'kariyer-ve-egitim-rotasi', 'is-ilanlari'],
  },
];

function toServiceItem(slug: string): ServiceItem[] {
  const tool = getToolEntry(slug);
  if (!tool) return [];
  return [
    {
      href: tool.href,
      icon: tool.icon,
      title: tool.title,
      description: tool.description,
      meta: TOOL_ACCESS_LABELS[tool.access],
    },
  ];
}

const GROUPS: ServiceGroup[] = CAREER_TOOL_GROUPS.map((group) => ({
  title: group.title,
  tone: group.tone,
  items: group.slugs.flatMap(toServiceItem),
}));

const JOB_SEARCH_STEPS: StepItem[] = [
  {
    title: 'Mesleğini ve denkliğini netleştir',
    description:
      'Mesleğin Almanya’da düzenlenmiş bir meslekse (örneğin sağlık, öğretmenlik, mühendislik unvanı) diploma denkliği (Anerkennung) başvurusunu erkenden planla.',
  },
  {
    title: 'Maaş beklentini gerçekçi kur',
    description: 'Brüt teklifin netini hesapla ve meslek, eyalet ve deneyime göre piyasa ortalamasıyla karşılaştır.',
  },
  {
    title: 'Almanca başvuru dosyanı hazırla',
    description: 'Fotoğraflı ve tarih sıralı bir özgeçmiş (Lebenslauf), ilana özel bir ön yazı (Anschreiben) ve referans belgeleri.',
  },
  {
    title: 'Doğru kanallardan başvur',
    description:
      'Kariyer platformları, işe alım firmaları ve Federal İş Ajansı’nın iş borsası (Jobbörse der Bundesagentur für Arbeit) en sık kullanılan kanallardır.',
  },
  {
    title: 'Vize ve oturum adımını planla',
    description: 'Türkiye’den başvuruyorsan iş teklifine uygun vize türünü ve gerekli belgeleri önceden öğren.',
  },
];

export default function KariyerPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: 'Ana Sayfa', url: '/' },
          { name: 'Kariyer Rehberi', url: PATH },
        ]}
      />
      <PageHead
        breadcrumb={[{ label: 'Ana Sayfa', href: '/' }, { label: 'Kariyer Rehberi' }]}
        eyebrow="Kariyer rehberi"
        title="Almanya'da kariyer:"
        accent="maaş, iş arama ve meslek rotası"
        description="Almanya'da iş arıyor, bir maaş teklifini değerlendiriyor ya da hangi meslek rotasının sana uyduğunu düşünüyorsan buradaki araçlarla başla."
        actions={
          <>
            <Button href="/maas-hesaplama" arrow>
              Maaşını hesapla
            </Button>
            <ArrowLink href="/is-ilanlari" tone="brand">
              İşe alım firmaları
            </ArrowLink>
          </>
        }
        media={
          <PhotoCard
            src="/images/site/frankfurt-skyline.webp"
            alt="Akşam ışıklarında Main Nehri üzerindeki köprü ve Frankfurt silueti"
            priority
          />
        }
      />

      <Section aria-labelledby="kariyer-araclari">
        <SectionHeader
          id="kariyer-araclari"
          title="Kariyer araçları"
          description="Maaş hesaplayıcıları ücretsiz üyelikle, soru-cevap araçlarının ilk üç sorusu girişsiz açık."
          link={{ href: '/almanya-araclari', label: 'Tüm araçlar' }}
        />
        <ServiceGrid groups={GROUPS} columns={3} className="mt-10" />
      </Section>

      <Section tone="band" aria-labelledby="is-arama-adimlari">
        <SectionHeader
          id="is-arama-adimlari"
          title="Almanya'da iş arama adımları"
          description="Çoğu başvuru süreci bu beş adımdan geçer. Sıralama mesleğine ve bulunduğun ülkeye göre değişebilir."
          className="mb-10"
        />
        <StepList steps={JOB_SEARCH_STEPS} className="max-w-3xl" />
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
          <ArrowLink href="/vize-secim" tone="brand">
            Sana uygun vizeyi bul
          </ArrowLink>
          <ArrowLink href="/belgeler" tone="brand">
            Yararlı belgeler
          </ArrowLink>
        </div>
      </Section>

      <DarkBand
        id="aramiza-katil"
        title="almanya101 ekibinde gönüllü ol"
        description="almanya101 gönüllülerden oluşan bir topluluk projesidir; ücretli pozisyonumuz yok. İçerik, yazılım, topluluk veya sosyal medya alanında katkı vermek istersen bize yaz."
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button href="/ekibimize-katil" arrow>
            Ekibimize Katıl
          </Button>
          <ArrowLink href="/iletisim" tone="light">
            İletişime Geç
          </ArrowLink>
        </div>
      </DarkBand>
    </>
  );
}
