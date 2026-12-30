import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { SectionHeader } from '@/components/site/SectionHeader';
import type { DirectoryCity } from './directory';

interface CityLinksProps {
  cities: readonly DirectoryCity[];
  title: string;
  description?: string;
  id?: string;
}

/** Crawlable list of the city pages with record counts, in reading columns. */
export function CityLinks({ cities, title, description, id = 'sehirler' }: CityLinksProps) {
  if (cities.length === 0) return null;

  return (
    <section aria-labelledby={`${id}-baslik`} className="py-16">
      <Container>
        <SectionHeader id={`${id}-baslik`} title={title} description={description} />
        <ul className="mt-8 columns-2 gap-x-8 sm:columns-3 lg:columns-4">
          {cities.map((city) => (
            <li key={city.slug} className="break-inside-avoid">
              <Link
                href={`/hizmet-rehberi/${city.slug}`}
                className="flex min-h-[44px] items-center justify-between gap-3 border-b border-line text-[15px] font-semibold text-ink transition-colors hover:text-brand-700 motion-reduce:transition-none"
              >
                <span className="min-w-0 truncate">{city.name}</span>
                <span className="shrink-0 text-sm font-normal tabular-nums text-muted">{city.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
