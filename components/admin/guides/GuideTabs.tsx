'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { AdminTabPanel, AdminTabs } from '@/components/admin/ui/AdminTabs';

type GuideTab = 'admin' | 'uygulama';

interface GuideTabsProps {
  initialTab: GuideTab;
  /** Both panels are rendered on the server; this component only switches between them. */
  adminGuide: ReactNode;
  appGuide: ReactNode;
}

const TABS = [
  { key: 'admin', label: 'Admin paneli' },
  { key: 'uygulama', label: 'Uygulama' },
];

export function GuideTabs({ initialTab, adminGuide, appGuide }: GuideTabsProps) {
  const [tab, setTab] = useState<GuideTab>(initialTab);

  useEffect(() => {
    const url = tab === 'uygulama' ? `${window.location.pathname}?tab=uygulama` : window.location.pathname;
    window.history.replaceState(window.history.state, '', `${url}${window.location.hash}`);
  }, [tab]);

  return (
    <div className="space-y-8">
      <AdminTabs
        idBase="guide"
        tabs={TABS}
        active={tab}
        onChange={(key) => setTab(key === 'uygulama' ? 'uygulama' : 'admin')}
        ariaLabel="Kılavuz sekmeleri"
      />
      <AdminTabPanel idBase="guide" active={tab}>
        {tab === 'uygulama' ? appGuide : adminGuide}
      </AdminTabPanel>
    </div>
  );
}
