import type { Metadata } from 'next';
import { createMetadata } from '@/lib/seo/metadata';
import { HomeCommunityBand } from '@/components/home/HomeCommunityBand';
import { HomeCostSection } from '@/components/home/HomeCostSection';
import { HomeFaqSection } from '@/components/home/HomeFaqSection';
import { HomeFooterNote } from '@/components/home/HomeFooterNote';
import { HomeGuideSection } from '@/components/home/HomeGuideSection';
import { HomeHero } from '@/components/home/HomeHero';
import { HomeNewsSection } from '@/components/home/HomeNewsSection';
import { HomeServicesSection } from '@/components/home/HomeServicesSection';
import { BreadcrumbJsonLd, FaqJsonLd, WebPageJsonLd } from '@/components/seo/JsonLd';
import { IntentStrip } from '@/components/site/IntentStrip';
import { getPublishedNewsItems } from '@/lib/public-news';
import { CANONICAL_SITE_URL, DEFAULT_META_DESCRIPTION, DEFAULT_SEO_TITLE } from '@/lib/utils/constants';
import { HOMEPAGE_FAQ_ITEMS, HOME_INTENT_ITEMS, HOME_PAGE_DATES } from '@/constants/home-data';
import { CONTACT_CHANNELS } from '@/constants/contact-channels';

export const metadata: Metadata = {
  ...createMetadata({
    title: DEFAULT_SEO_TITLE,
    description: DEFAULT_META_DESCRIPTION,
    path: '/',
    absoluteTitle: true,
    keywords: [
      'Almanya yaşam rehberi',
      'Almanya iş bulma',
      'Almanya Türk topluluğu',
      'Almanya iş ilanları',
      'Almanya belgeler',
    ],
  }),
  alternates: {
    canonical: `${CANONICAL_SITE_URL}/`,
    types: {
      'application/rss+xml': [
        { url: `${CANONICAL_SITE_URL}/feed.xml`, title: 'Almanya101 Haberler' },
        { url: `${CANONICAL_SITE_URL}/blog/feed.xml`, title: 'Almanya101 Blog' },
      ],
    },
  },
};

// ISR: news writes call revalidatePublicNews(); 5 minutes is the fallback.
export const revalidate = 300;

// Trailing slash: the WebPage @id equals the canonical URL of the home page.
const HOME_PAGE_URL = `${CANONICAL_SITE_URL}/`;
const WHATSAPP_COMMUNITY_HREF = CONTACT_CHANNELS.find((channel) => channel.id === 'whatsapp')?.href;

export default async function HomePage() {
  const newsItems = await getPublishedNewsItems(12);

  return (
    <>
      <WebPageJsonLd
        title="Almanya'da Yaşam ve İş İçin Türkçe Rehber"
        description={DEFAULT_META_DESCRIPTION}
        url={HOME_PAGE_URL}
        datePublished={HOME_PAGE_DATES.published}
        dateModified={HOME_PAGE_DATES.modified}
        speakable={{ cssSelector: ['.home-hero p', '.faq-section p'] }}
      />
      <BreadcrumbJsonLd items={[{ name: 'Ana Sayfa', url: HOME_PAGE_URL }]} />
      <FaqJsonLd items={HOMEPAGE_FAQ_ITEMS} />

      <HomeHero whatsappHref={WHATSAPP_COMMUNITY_HREF} />
      <IntentStrip label="Bugün neyi halledelim?" items={HOME_INTENT_ITEMS} />
      <HomeServicesSection />
      <HomeNewsSection items={newsItems} />
      <HomeGuideSection />
      <HomeCostSection />
      <HomeFaqSection />
      <HomeCommunityBand whatsappHref={WHATSAPP_COMMUNITY_HREF} />
      <HomeFooterNote />
    </>
  );
}
