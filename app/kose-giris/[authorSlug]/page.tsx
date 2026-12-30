import { notFound, permanentRedirect } from 'next/navigation';

interface LegacyAuthorLoginPageProps {
  params: Promise<{ authorSlug: string }>;
}

// Author slugs are lowercase latin letters, digits and hyphens (normalizeAuthorSlug).
const AUTHOR_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,79}$/;

export const metadata = {
  robots: { index: false, follow: false },
};

// Köşe yazarı girişi /authors altına taşındı. Daha önce paylaşılmış
// /kose-giris/<slug> linkleri kırılmasın diye kalıcı yönlendirme yapılır.
export default async function LegacyAuthorLoginPage({ params }: LegacyAuthorLoginPageProps) {
  const { authorSlug } = await params;
  const slug = authorSlug.trim().toLowerCase();
  if (!AUTHOR_SLUG_PATTERN.test(slug)) notFound();
  permanentRedirect(`/authors/${slug}`);
}
