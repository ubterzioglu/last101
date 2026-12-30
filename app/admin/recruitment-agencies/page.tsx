import RecruitmentAgenciesAdminClient from '@/components/RecruitmentAgenciesAdminClient';

interface RecruitmentAgenciesAdminPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function RecruitmentAgenciesAdminPage({ searchParams }: RecruitmentAgenciesAdminPageProps) {
  const { tab } = await searchParams;
  return <RecruitmentAgenciesAdminClient initialTab={tab} />;
}
