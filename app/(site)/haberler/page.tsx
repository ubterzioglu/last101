import { createMetadata } from '@/lib/seo/metadata';
import { BreadcrumbJsonLd, WebPageJsonLd } from '@/components/seo/JsonLd';
import { EmptyState } from '@/components/news/EmptyState';
import { NewsArchiveClient } from '@/components/news/NewsArchiveClient';
import { NewsHeroCard } from '@/components/news/NewsHeroCard';
import { PageHead } from '@/components/site/PageHead';
import { Section } from '@/components/ui/Section';
import { getFeaturedNewsArticle, getPublishedNewsFeed } from '@/lib/public-news';
import { SITE_URL } from '@/lib/utils/constants';

export const metadata = createMetadata({
  title: "Almanya Haberleri: Almanya'daki Türkler İçin Güncel Gelişmeler",
  description:
    "Almanya, Türkiye, Avrupa ve dünyadan güncel haberler; Almanya'daki Türk topluluğunu ilgilendiren gelişmeler, siyaset, ekonomi ve yaşam başlıkları tek akışta.",
  path: '/haberler',
});

// ISR: news writes call revalidatePublicNews(); 5 minutes covers direct ingestion writes.
export const revalidate = 300;

export default async function HaberlerPage() {
  const heroArticle = await getFeaturedNewsArticle();
  const initialFeed = await getPublishedNewsFeed({
    limit: 12,
    excludeId: heroArticle?.id,
  });
  const pageUrl = new URL('/haberler', SITE_URL).toString();

  return (
    <>
      <WebPageJsonLd
        title="Almanya Haberleri"
        description="Almanya, Türkiye, Avrupa ve dünyadan güncel haberler; Almanya'daki Türk topluluğunu ilgilendiren gelişmeler tek akışta."
        url={pageUrl}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Ana Sayfa', url: new URL('/', SITE_URL).toString() },
          { name: 'Haberler', url: pageUrl },
        ]}
      />

      <PageHead
        breadcrumb={[{ label: 'Ana Sayfa', href: '/' }, { label: 'Haberler' }]}
        eyebrow="Haberler"
        title="Almanya haberleri"
        description="Almanya'daki Türkleri ilgilendiren gelişmeler: vize ve oturum, çalışma hayatı, ekonomi ve günlük yaşam. Her haber yayından önce editörümüz tarafından incelenir ve kaynağıyla birlikte verilir."
      />

      <Section>
        {!heroArticle && initialFeed.items.length === 0 ? (
          <EmptyState
            title="Henüz yayınlanmış haber bulunmuyor"
            description="Haber akışımız hazırlanıyor. Kısa süre sonra Almanya, Türkiye ve Avrupa gündeminden güncel başlıklar burada yayımlanacak."
          />
        ) : (
          <div className="space-y-12">
            {heroArticle ? <NewsHeroCard article={heroArticle} /> : null}
            <NewsArchiveClient
              initialItems={initialFeed.items}
              initialCursor={initialFeed.nextCursor}
              heroId={heroArticle?.id}
            />
          </div>
        )}
      </Section>
    </>
  );
}
