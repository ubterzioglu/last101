'use client';

import { useEffect, useState } from 'react';
import { useAdminSummary } from '@/components/admin/AdminSessionContext';
import ProviderSubmissionsAdminClient from '@/components/admin/ProviderSubmissionsAdminClient';
import { ServiceFinderAdminClient } from '@/components/admin/serviceFinder/ServiceFinderAdminClient';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { AdminTabPanel, AdminTabs } from '@/components/admin/ui/AdminTabs';

type HizmetTab = 'oneriler' | 'otomatik-tarama';

function normalizeTab(value: string | undefined): HizmetTab {
  return value === 'otomatik-tarama' ? 'otomatik-tarama' : 'oneriler';
}

interface HizmetRehberiAdminClientProps {
  initialTab?: string;
  initialStatus?: string;
}

/** Hizmet Rehberi: kullanıcı önerileri ve Service Finder otomatik taraması, iki sekmede. */
export function HizmetRehberiAdminClient({ initialTab, initialStatus }: HizmetRehberiAdminClientProps) {
  const { summary } = useAdminSummary();
  const [tab, setTab] = useState<HizmetTab>(() => normalizeTab(initialTab));
  const [status, setStatus] = useState(initialStatus);

  // Keep ?tab= (and the öneri status filter) in the address bar for reloads and shared links.
  useEffect(() => {
    const params = new URLSearchParams();
    params.set('tab', tab);
    if (tab === 'oneriler' && status) params.set('status', status);
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?${params}`);
  }, [tab, status]);

  const tabs = [
    { key: 'oneriler', label: 'Kullanıcı Önerileri', count: summary?.directories.pendingProviders ?? undefined },
    { key: 'otomatik-tarama', label: 'Otomatik Tarama', count: summary?.directories.serviceFinderPending ?? undefined },
  ];

  return (
    <div className="min-h-screen bg-page text-ink">
      <AdminPageHeader
        eyebrow="Dizinler"
        title="Hizmet Rehberi"
        description="Kullanıcıların gönderdiği uzman önerilerini ve otomatik taramanın bulduğu adayları incele, rehbere ekle."
      />
      <div className="space-y-6 px-4 py-8 sm:px-6 lg:px-9">
        <AdminTabs
          idBase="hizmet"
          tabs={tabs}
          active={tab}
          onChange={(key) => setTab(normalizeTab(key))}
          ariaLabel="Hizmet rehberi sekmeleri"
        />
        <AdminTabPanel idBase="hizmet" active={tab}>
          {tab === 'oneriler' ? (
            <ProviderSubmissionsAdminClient initialStatus={status} onStatusChange={setStatus} />
          ) : (
            <ServiceFinderAdminClient />
          )}
        </AdminTabPanel>
      </div>
    </div>
  );
}
