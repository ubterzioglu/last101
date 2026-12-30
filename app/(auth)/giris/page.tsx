import { Suspense } from 'react';
import { createMetadata } from '@/lib/seo/metadata';
import { safeNextPath } from '@/lib/utils/safe-next';
import GirisClient from './GirisClient';

export const metadata = createMetadata({
  title: 'Üye Girişi',
  description: 'Almanya101 araçlarını kullanmak için ücretsiz üye olun veya giriş yapın.',
  path: '/giris',
  noIndex: true,
});

export const dynamic = 'force-dynamic';

export default async function GirisPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; mod?: string | string[] }>;
}) {
  const { next, mod } = await searchParams;
  // Open-redirect guard: same-origin paths only (see lib/utils/safe-next.ts).
  const safeNext = safeNextPath(Array.isArray(next) ? next[0] : next);
  const initialMode = (Array.isArray(mod) ? mod[0] : mod) === 'kayit' ? 'register' : 'login';

  return (
    <Suspense fallback={null}>
      <GirisClient next={safeNext} initialMode={initialMode} />
    </Suspense>
  );
}
