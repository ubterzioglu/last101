import { notFound, permanentRedirect } from 'next/navigation';

interface LegacyAuthorPanelPageProps {
  params: Promise<{ authorSlug: string }>;
}

// Author slugs are lowercase latin letters, digits and hyphens (normalizeAuthorSlug).
const AUTHOR_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,79}$/;

export const metadata = {
  robots: { index: false, follow: false },
};

// Köşe yazarı paneli /authors/<slug>/panel altına taşındı. Eski
// /kose-panel/<slug> linkleri kalıcı olarak yeni route'a yönlendirilir.
export default async function LegacyAuthorPanelPage({ params }: LegacyAuthorPanelPageProps) {
  const { authorSlug } = await params;
  const slug = authorSlug.trim().toLowerCase();
  if (!AUTHOR_SLUG_PATTERN.test(slug)) notFound();
  permanentRedirect(`/authors/${slug}/panel`);
}
