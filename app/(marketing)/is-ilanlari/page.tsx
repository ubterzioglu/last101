import { MapPin } from 'lucide-react';
import { createMetadata } from '@/lib/seo/metadata';
import { RecruitmentAgencies } from '@/components/sections/RecruitmentAgencies';
import { countByAgencyCategory, type DirectoryAgency } from '@/components/sections/agency-directory';
import { PageHead } from '@/components/site/PageHead';
import { PhotoCard } from '@/components/site/PhotoCard';
import { Container } from '@/components/ui/Container';
import { RECRUITMENT_AGENCIES } from '@/constants/recruitment-agencies';

export const metadata = createMetadata({
  title: "Almanya'da İşe Alım Firmaları ve Kariyer Platformları",
  description:
    "Almanya'daki işe alım ajansları, İngilizce işe alan şirketler ve kariyer platformları: kategoriye göre filtrele, ara ve doğrudan siteye git.",
  path: '/is-ilanlari',
});

// Only the fields the cards and filters use reach the client; ids stay stable by list order.
const AGENCIES: DirectoryAgency[] = RECRUITMENT_AGENCIES.map((agency, index) => ({
  id: String(index + 1),
  name: agency.name,
  url: agency.url,
  description: agency.description,
  category: agency.category ?? '',
  subCategory: agency.subCategory ?? '',
}));

export default function IsIlanlariPage() {
  const agencies = AGENCIES;

  return (
    <>
      <PageHead
        eyebrow="İşe Alım Firmaları"
        title="Almanya'daki İş Bulma Ajansları ve Şirketler"
        description="Almanya'da faaliyet gösteren işe alım ajansları, İngilizce çalışılabilen şirketler ve kariyer platformları. Kategoriye göre filtrele, ara ve doğrudan siteye git."
        stats={[
          { value: String(countByAgencyCategory(agencies, 'İş Bulma Ajansları')), label: 'İş Bulma Ajansı' },
          { value: String(countByAgencyCategory(agencies, 'İngilizce İşe Alan Şirketler')), label: 'İngilizce İşe Alan Şirket' },
          { value: String(countByAgencyCategory(agencies, 'İş ve Kariyer Platformları')), label: 'İş ve Kariyer Platformu' },
        ]}
        media={
          <PhotoCard
            src="/images/site/berlin-brandenburger-tor-aksam.webp"
            alt="Akşam ışığında Brandenburg Kapısı"
            chip={{ label: 'Berlin', icon: MapPin }}
            priority
          />
        }
      />
      <Container className="py-12">
        <RecruitmentAgencies agencies={agencies} />
      </Container>
    </>
  );
}
