import { HizmetRehberiAdminClient } from '@/components/admin/HizmetRehberiAdminClient';

interface HizmetRehberiAdminPageProps {
  searchParams: Promise<{ tab?: string; status?: string }>;
}

export default async function HizmetRehberiAdminPage({ searchParams }: HizmetRehberiAdminPageProps) {
  const { tab, status } = await searchParams;
  return <HizmetRehberiAdminClient initialTab={tab} initialStatus={status} />;
}
