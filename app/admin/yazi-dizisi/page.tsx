import CornerAdminClient from '@/components/CornerAdminClient';

interface CornerAdminPageProps {
  searchParams: Promise<{ tab?: string; status?: string }>;
}

export default async function CornerAdminPage({ searchParams }: CornerAdminPageProps) {
  const { tab, status } = await searchParams;
  return <CornerAdminClient initialTab={tab} initialStatus={status} />;
}
