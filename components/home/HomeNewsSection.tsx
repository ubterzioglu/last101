import { NewsCarousel } from '@/components/sections/NewsCarousel';
import type { NewsCarouselItem } from '@/components/sections/NewsCarousel';
import { SectionHeader } from '@/components/site/SectionHeader';
import { Section } from '@/components/ui/Section';
import { hasFreshHomeNews } from './home-news';

interface HomeNewsSectionProps {
  items: Array<NewsCarouselItem & { publishedAt: string }>;
  /** Render time (ISR); injectable for tests. */
  now?: Date;
}

/** Full-bleed band with the latest news; hidden while the newest item is older than 30 days. */
export function HomeNewsSection({ items, now }: HomeNewsSectionProps) {
  if (!hasFreshHomeNews(items, now)) return null;

  return (
    <Section tone="band" aria-labelledby="home-news-title">
      <SectionHeader
        id="home-news-title"
        eyebrow="Gündem"
        title="Güncel Haberler"
        link={{ href: '/haberler', label: 'Tüm haberler' }}
        className="mb-10"
      />
      <NewsCarousel items={items} />
    </Section>
  );
}
