import { AdminPanelGuide } from '@/components/admin/guides/AdminPanelGuide';
import { AppGuide } from '@/components/admin/guides/AppGuide';
import { GuideTabs } from '@/components/admin/guides/GuideTabs';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';

export const metadata = {
  robots: { index: false, follow: false },
};

interface AdminGuidesPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function AdminGuidesPage({ searchParams }: AdminGuidesPageProps) {
  const { tab } = await searchParams;
  return (
    <div className="min-h-screen bg-page text-ink">
      <AdminPageHeader
        eyebrow="Sistem"
        title="Kılavuz"
        description="Admin paneli sekmesi panel bölümlerini ve işlemlerini, Uygulama sekmesi kullanıcıların siteyi nasıl kullandığını anlatır."
      />
      <div className="px-4 py-8 sm:px-6 lg:px-9">
        <GuideTabs
          initialTab={tab === 'uygulama' ? 'uygulama' : 'admin'}
          adminGuide={<AdminPanelGuide />}
          appGuide={<AppGuide />}
        />
      </div>
    </div>
  );
}
