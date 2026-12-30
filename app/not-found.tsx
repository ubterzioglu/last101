import { ArrowLink } from '@/components/site/ArrowLink';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { createMetadata } from '@/lib/seo/metadata';

export const metadata = createMetadata({
  title: 'Sayfa bulunamadı',
  description: 'Aradığın sayfa burada değil. Ana sayfadan veya araçlardan devam edebilirsin.',
  path: '/404',
  noIndex: true,
});

// The header above already carries the brand mark, so the page starts with the 404 itself.
export default function NotFound() {
  return (
    <section aria-labelledby="not-found-title" className="py-16 md:py-24">
      <Container className="flex flex-col items-center text-center">
        <p className="text-[clamp(6rem,18vw,11rem)] font-extrabold leading-none tracking-[-0.06em] text-brand-600">
          404
        </p>

        <h1
          id="not-found-title"
          className="mt-6 text-[clamp(2.25rem,4vw,3.5rem)] font-extrabold leading-[1.06] tracking-[-0.04em] text-ink"
        >
          Sayfa bulunamadı
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted md:text-[17px]">
          Aradığın sayfa taşınmış ya da kaldırılmış olabilir. Ana sayfadan, araçlardan veya hizmet rehberinden devam
          edebilirsin.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          <Button href="/" arrow>
            Ana sayfaya dön
          </Button>
          <ArrowLink href="/almanya-araclari">Tüm araçlar</ArrowLink>
          <ArrowLink href="/hizmet-rehberi">Hizmet rehberi</ArrowLink>
        </div>
      </Container>
    </section>
  );
}
