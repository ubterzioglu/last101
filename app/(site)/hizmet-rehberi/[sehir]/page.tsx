import { notFound } from 'next/navigation';
import { BreadcrumbJsonLd, JsonLd, buildWebPageJsonLd } from '@/components/seo/JsonLd';
import { ArrowLink } from '@/components/site/ArrowLink';
import { CtaRow } from '@/components/site/CtaRow';
import { PageHead } from '@/components/site/PageHead';
import { SECTION_TITLE_CLASS } from '@/components/site/SectionHeader';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { PROVIDER_CATEGORIES } from '@/lib/rehber/types';
import { createMetadata } from '@/lib/seo/metadata';
import { CANONICAL_SITE_URL } from '@/lib/utils/constants';
import { cn } from '@/lib/utils/cn';
import { CityLinks } from '../CityLinks';
import {
  categoryKey,
  describeCategories,
  describeCategoryCounts,
  type DirectoryProvider,
} from '../directory';
import { ProviderCard } from '../ProviderCard';
import { getCityDirectory } from '../providers-server';

// Same window as /hizmet-rehberi; city pages render on first request, then stay cached.
export const revalidate = 600;

export function generateStaticParams(): Array<{ sehir: string }> {
  return [];
}

interface CityPageProps {
  params: Promise<{ sehir: string }>;
}

const SLUG_PATTERN = /^[a-z0-9-]{2,80}$/;

async function loadCity(slug: string) {
  if (!SLUG_PATTERN.test(slug)) return null;
  try {
    return await getCityDirectory(slug);
  } catch (error) {
    console.error('[hizmet-rehberi/sehir]', error);
    return null;
  }
}

function countsOf(providers: readonly DirectoryProvider[]): Record<string, number> {
  const counts: Record<string, number> = { total: providers.length };
  for (const provider of providers) {
    const key = categoryKey(provider.type);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

const SCHEMA_TYPES: Record<string, string> = { doctor: 'Physician', lawyer: 'Attorney' };

function providerNode(provider: DirectoryProvider, cityName: string) {
  return {
    '@type': SCHEMA_TYPES[categoryKey(provider.type)] ?? 'LocalBusiness',
    name: provider.name,
    address: {
      '@type': 'PostalAddress',
      ...(provider.address ? { streetAddress: provider.address } : {}),
      addressLocality: cityName,
      addressCountry: 'DE',
    },
    ...(provider.phone ? { telephone: provider.phone } : {}),
    ...(provider.website ? { url: provider.website } : {}),
    knowsLanguage: ['tr', 'de'],
  };
}

export async function generateMetadata({ params }: CityPageProps) {
  const { sehir } = await params;
  const data = await loadCity(sehir);
  if (!data) {
    return createMetadata({ title: 'Şehir bulunamadı', description: 'Bu şehir için rehber sayfası yok.', noIndex: true });
  }

  const counts = countsOf(data.providers);
  return createMetadata({
    title: `${data.city.name}: Türkçe Hizmet Veren ${capitalizeWords(describeCategories(counts))}`,
    description: `${data.city.name} ve çevresinde Türkçe konuşan ${describeCategoryCounts(counts)}. Telefon, adres ve web sitesi bilgileriyle almanya101 hizmet rehberi.`,
    path: `/hizmet-rehberi/${data.city.slug}`,
  });
}

function capitalizeWords(value: string): string {
  return value
    .split(' ')
    .map((word) => (word === 've' ? word : word.charAt(0).toLocaleUpperCase('tr-TR') + word.slice(1)))
    .join(' ');
}

export default async function HizmetRehberiCityPage({ params }: CityPageProps) {
  const { sehir } = await params;
  const data = await loadCity(sehir);
  if (!data) notFound();

  const { city, providers, otherCities } = data;
  const counts = countsOf(providers);
  const pageUrl = `${CANONICAL_SITE_URL}/hizmet-rehberi/${city.slug}`;
  const groups = PROVIDER_CATEGORIES.map((category) => ({
    category,
    providers: providers.filter((provider) => categoryKey(provider.type) === category.id),
  })).filter((group) => group.providers.length > 0);

  return (
    <>
      <JsonLd
        data={buildWebPageJsonLd({
          title: `${city.name}: Türkçe hizmet veren ${describeCategories(counts)}`,
          description: `${city.name} ve çevresinde Türkçe konuşan ${describeCategoryCounts(counts)}.`,
          url: pageUrl,
          type: 'CollectionPage',
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: providers.length,
            itemListElement: providers.map((provider, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              item: providerNode(provider, city.name),
            })),
          },
        })}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Ana Sayfa', url: `${CANONICAL_SITE_URL}/` },
          { name: 'Hizmet Rehberi', url: `${CANONICAL_SITE_URL}/hizmet-rehberi` },
          { name: city.name, url: pageUrl },
        ]}
      />

      <PageHead
        breadcrumb={[
          { label: 'Ana Sayfa', href: '/' },
          { label: 'Hizmet Rehberi', href: '/hizmet-rehberi' },
          { label: city.name },
        ]}
        title={`${city.name}:`}
        accent={`Türkçe hizmet veren ${describeCategories(counts)}`}
        description={`${city.name} ve çevresinde ${describeCategoryCounts(counts)} listeleniyor. Görüşmeden önce dili, ücreti ve koşulları hizmet verenle teyit et.`}
        stats={[
          { value: String(providers.length), label: 'Kayıt' },
          ...groups.map((group) => ({ value: String(group.providers.length), label: group.category.label })),
        ]}
        actions={
          <>
            {groups.length > 1
              ? groups.map((group, index) => (
                  <Button
                    key={group.category.id}
                    href={`#${group.category.id}`}
                    variant={index === 0 ? 'primary' : 'outline'}
                  >
                    {group.category.label} listesi
                  </Button>
                ))
              : null}
            <ArrowLink href="/hizmet-rehberi">Bütün şehirlerde ara</ArrowLink>
          </>
        }
      />

      {groups.map((group, index) => (
        <section
          key={group.category.id}
          id={group.category.id}
          aria-labelledby={`${group.category.id}-baslik`}
          className={cn('scroll-mt-24 py-16', index % 2 === 1 && 'bg-band')}
        >
          <Container>
            <h2 id={`${group.category.id}-baslik`} className={cn(SECTION_TITLE_CLASS, 'text-ink')}>
              {group.category.label}: {group.providers.length} kayıt
            </h2>
            <ul className="mt-8 grid gap-[22px] md:grid-cols-2 lg:grid-cols-3">
              {group.providers.map((provider) => (
                <li key={provider.id} className="flex">
                  <ProviderCard provider={provider} category={group.category} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ))}

      <CityLinks
        cities={otherCities}
        title="Diğer şehirler"
        description="Türkçe hizmet veren uzmanları başka bir şehirde de ara."
        id="diger-sehirler"
      />

      <CtaRow
        eyebrow="Listeyi büyüt"
        title={`${city.name} için bir uzman mı biliyorsun?`}
        description="Türkçe hizmet veren güvenilir bir uzmanı öner. Ekibimiz kontrol eder, uygunsa listeye ekler."
        action={
          <Button href="/hizmet-rehberi/oneri" arrow>
            Uzman öner
          </Button>
        }
      />
    </>
  );
}
