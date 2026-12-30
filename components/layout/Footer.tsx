import Link from 'next/link';
import type { ReactNode } from 'react';
import { CookieSettingsButton } from '@/components/analytics/CookieSettingsButton';
import { BrandLogo } from '@/components/site/BrandLogo';
import { Container } from '@/components/ui/Container';
import { withoutHidden } from '@/constants/navigation';
import { TOOLS_HUB_HREF } from '@/lib/tools/registry';
import { SITE_NAME } from '@/lib/utils/constants';

interface FooterLink {
  href: string;
  label: string;
}

const FOOTER_LEGAL_LINKS: readonly FooterLink[] = [
  { href: '/hakkimizda', label: 'Hakkımızda' },
  { href: '/blog', label: 'Blog' },
  { href: '/yayin-ilkeleri', label: 'Yayın İlkeleri' },
  { href: '/iletisim', label: 'İletişim' },
  { href: '/ekibimize-katil', label: 'Ekibimize Katıl' },
  { href: '/gizlilik-politikasi', label: 'Gizlilik Politikası' },
  { href: '/kullanim-sartlari', label: 'Kullanım Şartları' },
  { href: '/kvkk-gdpr-ccpa', label: 'KVKK / GDPR / CCPA' },
  { href: '/cerez-politikasi', label: 'Çerez Politikası' },
  { href: '/impressum', label: 'Impressum' },
];

const FOOTER_CONTENT_LINKS: readonly FooterLink[] = [
  { href: '/almanyada-yasam', label: "Almanya'da Yaşam" },
  { href: '/haberler', label: 'Haberler' },
  { href: '/belgeler', label: 'Yararlı Belgeler' },
  { href: TOOLS_HUB_HREF, label: 'Almanya Araçları' },
  { href: '/kariyer', label: 'Kariyer Rehberi' },
  { href: '/hizmet-rehberi', label: 'Hizmet Rehberi' },
  { href: '/is-ilanlari', label: 'İşe Alım Firmaları' },
];

interface FooterProps {
  /** Optional right-hand note on the copyright row, e.g. a last-updated line. */
  note?: ReactNode;
  /** Sections without content (empty blog/rehber), left out of the links. */
  hiddenHrefs?: readonly string[];
}

export function Footer({ note, hiddenHrefs = [] }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-page">
      <Container>
        <div className="flex flex-col gap-6 py-10 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-4 xl:flex-col xl:items-start xl:gap-2">
            {/* White word mark: on a small ink chip so it stays legible on the light footer. */}
            <Link href="/" className="shrink-0">
              <BrandLogo variant="wordmark" alt={SITE_NAME} onChip imgClassName="h-6 w-auto" />
            </Link>
            <p className="text-sm text-muted">yalnız değilsin! almanya101 seninle!</p>
          </div>

          <div className="flex flex-col gap-3 xl:items-end">
            <nav aria-label="İçerik ve araç bağlantıları">
              <ul className="flex flex-wrap gap-x-4 gap-y-2 xl:justify-end">
                {withoutHidden(FOOTER_CONTENT_LINKS, hiddenHrefs).map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className="text-sm font-semibold text-ink transition-colors hover:text-brand-700">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Kurumsal bağlantılar">
              <ul className="flex flex-wrap gap-x-4 gap-y-2 xl:justify-end">
                {withoutHidden(FOOTER_LEGAL_LINKS, hiddenHrefs).map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className="text-sm text-muted transition-colors hover:text-ink">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-line py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {SITE_NAME}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {note ? <div>{note}</div> : null}
            <CookieSettingsButton />
          </div>
        </div>
      </Container>
    </footer>
  );
}
