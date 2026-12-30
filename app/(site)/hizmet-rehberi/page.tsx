import { BreadcrumbJsonLd, CollectionPageJsonLd } from '@/components/seo/JsonLd';
import { CtaRow } from '@/components/site/CtaRow';
import { PageHead } from '@/components/site/PageHead';
import { PhotoCard } from '@/components/site/PhotoCard';
import { ArrowLink } from '@/components/site/ArrowLink';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { createMetadata } from '@/lib/seo/metadata';
import { CANONICAL_SITE_URL } from '@/lib/utils/constants';
import { CityLinks } from './CityLinks';
import { describeCategories, describeCategoryCounts } from './directory';
import HizmetRehberiClient from './HizmetRehberiClient';
import { PAGE_SIZE } from './provider-display';
import { getProviderDirectorySafe } from './providers-server';
import { RehberSteps } from './RehberSteps';

// ISR: provider writes call revalidatePublicProviders(); 10 minutes is the fallback.
export const revalidate = 600;

const PAGE_PATH = '/hizmet-rehberi';
const PAGE_URL = `${CANONICAL_SITE_URL}${PAGE_PATH}`;
const TITLE = "Almanya'da Türkçe Hizmet Veren Doktor, Avukat ve Uzmanlar";
const DESCRIPTION =
  "Almanya'da Türkçe konuşan doktor ve avukatları şehre ve uzmanlık alanına göre bul. Telefon, adres ve web sitesi bilgileriyle ücretsiz rehber.";

export const metadata = createMetadata({ title: TITLE, description: DESCRIPTION, path: PAGE_PATH });

export default async function HizmetRehberiPage() {
  const { directory, failed } = await getProviderDirectorySafe();
  const { categoryCounts, cities, cityPages, tags, total } = directory;

  const stats = [
    { value: total.toLocaleString('tr-TR'), label: 'Kayıt' },
    ...(categoryCounts.doctor ? [{ value: categoryCounts.doctor.toLocaleString('tr-TR'), label: 'Doktor' }] : []),
    ...(categoryCounts.lawyer ? [{ value: categoryCounts.lawyer.toLocaleString('tr-TR'), label: 'Avukat' }] : []),
    { value: cities.length.toLocaleString('tr-TR'), label: 'Şehir' },
  ];

  return (
    <>
      <CollectionPageJsonLd
        title={TITLE}
        description={DESCRIPTION}
        url={PAGE_URL}
        items={cityPages.map((city) => ({
          url: `${PAGE_PATH}/${city.slug}`,
          name: `${city.name}: Türkçe hizmet veren ${describeCategories(categoryCounts)}`,
        }))}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Ana Sayfa', url: `${CANONICAL_SITE_URL}/` },
          { name: 'Hizmet Rehberi', url: PAGE_URL },
        ]}
      />

      <PageHead
        breadcrumb={[{ label: 'Ana Sayfa', href: '/' }, { label: 'Hizmet Rehberi' }]}
        title="Almanya'da Türkçe hizmet veren"
        accent={`${describeCategories(categoryCounts)}`}
        description={
          total > 0
            ? `${describeCategoryCounts(categoryCounts)}, ${cities.length.toLocaleString('tr-TR')} şehirde. Kayıtlar herkese açık kaynaklardan ve topluluk önerilerinden derlenir. Görüşmeden önce dili, ücreti ve koşulları hizmet verenle teyit et.`
            : 'Türkçe hizmet veren doktor ve avukatları şehre ve uzmanlık alanına göre bul.'
        }
        stats={total > 0 ? stats : undefined}
        actions={
          <>
            <Button href="#rehber-arama" arrow>
              Uzman bul
            </Button>
            <ArrowLink href="/hizmet-rehberi/oneri">Uzman öner</ArrowLink>
          </>
        }
        media={
          <PhotoCard
            src="/images/site/ofis-ekip.webp"
            alt="Birlikte çalışan bir ekip"
            chip={{ label: 'Türkçe hizmet veren uzmanlar' }}
            priority
          />
        }
      />

      <Container id="rehber-arama" className="scroll-mt-24 py-12">
        {failed ? (
          <div role="alert" className="rounded-card border border-line bg-white px-6 py-16 text-center text-sm text-muted">
            Rehber şu an yüklenemedi. Birkaç dakika sonra tekrar dene.
          </div>
        ) : (
          <HizmetRehberiClient
            summary={{ total, categoryCounts, cities, tags }}
            initialProviders={directory.providers.slice(0, PAGE_SIZE)}
          />
        )}
      </Container>

      <CityLinks
        cities={cityPages}
        title="Şehrine göre uzman bul"
        description="Her şehir sayfasında o şehirdeki bütün kayıtlar kategoriye göre listelenir."
      />

      <RehberSteps />

      <CtaRow
        eyebrow="Listeyi büyüt"
        title="Aradığın uzman listede yok mu?"
        description="Türkçe hizmet veren güvenilir bir uzman biliyorsan öner. Ekibimiz kontrol eder, uygunsa listeye ekler."
        action={
          <Button href="/hizmet-rehberi/oneri" arrow>
            Uzman öner
          </Button>
        }
      />
    </>
  );
}
