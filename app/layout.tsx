import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { AnalyticsScripts } from '@/components/analytics/AnalyticsScripts';
import { CookieConsent } from '@/components/analytics/CookieConsent';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { OrganizationJsonLd, WebSiteJsonLd } from '@/components/seo/JsonLd';
import { getContentAvailability, hiddenSectionHrefs } from '@/lib/content/availability';
import {
  DEFAULT_KEYWORDS,
  DEFAULT_META_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  DEFAULT_SEO_TITLE,
  SEO_SITE_NAME,
  SITE_URL,
} from '@/lib/utils/constants';
import { SITE_COLORS } from '@/constants/design-tokens';
import { INDEX_ROBOTS } from '@/lib/seo/metadata';

const jakarta = Plus_Jakarta_Sans({
  // latin-ext carries the Turkish letters (ğ, ş, ı, İ) so they do not fall back.
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-sans',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: DEFAULT_SEO_TITLE,
  description: DEFAULT_META_DESCRIPTION,
  keywords: [...DEFAULT_KEYWORDS],
  authors: [{ name: SEO_SITE_NAME }],
  creator: SEO_SITE_NAME,
  publisher: SEO_SITE_NAME,
  alternates: {
    types: {
      'application/rss+xml': [
        { url: `${SITE_URL}/feed.xml`, title: `${SEO_SITE_NAME} Haberler` },
        { url: `${SITE_URL}/blog/feed.xml`, title: `${SEO_SITE_NAME} Blog` },
      ],
    },
  },

  openGraph: {
    type: 'website',
    locale: 'tr_TR',
    siteName: SEO_SITE_NAME,
    url: SITE_URL,
    title: DEFAULT_SEO_TITLE,
    description: DEFAULT_META_DESCRIPTION,
    images: [
      {
        url: `${SITE_URL}${DEFAULT_OG_IMAGE}`,
        width: 1200,
        height: 630,
        alt: DEFAULT_SEO_TITLE,
        type: 'image/png',
      },
    ],
  },

  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_SEO_TITLE,
    description: DEFAULT_META_DESCRIPTION,
    images: [`${SITE_URL}${DEFAULT_OG_IMAGE}`],
  },

  robots: INDEX_ROBOTS,

  manifest: '/manifest.webmanifest',

  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/icon-512.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },

  verification: {
    // NEXT_PUBLIC_GSC_VERIFICATION ortam değişkeni set edildiğinde Google Search Console doğrulaması aktifleşir.
    ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION }
      : {}),
  },

  // Google yer meta etiketlerini hedefleme sinyali olarak kullanmıyor;
  // doğrulanmamış Berlin konumu yanıltıcı olacağı için kaldırıldı
  // (bkz. docs/plans/seo-geo-2026-10-21.md P2).
  other: {
    'content-language': 'tr',
  },
};

export const viewport: Viewport = {
  // Same as manifest theme_color: the sticky header is the ink band.
  themeColor: SITE_COLORS.ink.DEFAULT,
  width: 'device-width',
  initialScale: 1,
};

async function loadHiddenSectionHrefs(): Promise<string[]> {
  try {
    return hiddenSectionHrefs(await getContentAvailability());
  } catch {
    return [];
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Empty sections (no blog post, no rehber article) stay out of the menus.
  const hiddenHrefs = await loadHiddenSectionHrefs();

  return (
    <html lang="tr" className={jakarta.variable}>
      <head>
        {/* Structured Data */}
        <OrganizationJsonLd />
        <WebSiteJsonLd />
      </head>
      {/* app/admin/layout.tsx sets body[data-admin] before hydration; the attribute mismatch is expected. */}
      <body className="font-sans antialiased min-h-screen flex flex-col" suppressHydrationWarning>
        {/* Skip to main content link for accessibility */}
        <a href="#main-content" className="skip-to-main">
          Ana içeriğe atla
        </a>

        <Header hiddenHrefs={hiddenHrefs} />
        <main id="main-content" className="flex-grow">
          {children}
        </main>
        <Footer hiddenHrefs={hiddenHrefs} />
        {/* İzleme betikleri yalnızca açık analitik izin sonrası yüklenir. */}
        <AnalyticsScripts />
        <CookieConsent />
      </body>
    </html>
  );
}
