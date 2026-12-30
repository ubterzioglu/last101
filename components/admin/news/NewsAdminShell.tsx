'use client';

import type { ReactNode } from 'react';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { AdminTabPanel, AdminTabs } from '@/components/admin/ui/AdminTabs';

export type NewsAdminTab = 'kuyruk' | 'editor' | 'kaynaklar' | 'pipeline' | 'ayarlar' | 'kilavuz';

export interface NewsAdminTabItem {
  id: NewsAdminTab;
  label: string;
}

interface NewsAdminShellProps {
  title: string;
  description: string;
  tabs: readonly NewsAdminTabItem[];
  activeTab: NewsAdminTab;
  onTabChange: (tab: NewsAdminTab) => void;
  children: ReactNode;
}

const ID_BASE = 'news-admin';

/**
 * Presentation frame for the news admin: page header and an ARIA tablist, with the active section
 * as `children`. Navigation and logout live in the admin sidebar; state lives in `NewsAdminPanel`.
 */
export function NewsAdminShell({ title, description, tabs, activeTab, onTabChange, children }: NewsAdminShellProps) {
  return (
    <div className="min-h-screen bg-page text-ink">
      <AdminPageHeader eyebrow="İçerik" title={title} description={description} />

      <div className="px-4 sm:px-6 lg:px-9">
        <AdminTabs
          idBase={ID_BASE}
          tabs={tabs.map((tab) => ({ key: tab.id, label: tab.label }))}
          active={activeTab}
          onChange={(key) => onTabChange(key as NewsAdminTab)}
          ariaLabel="Haber yönetimi bölümleri"
        />
        <AdminTabPanel idBase={ID_BASE} active={activeTab} className="py-8">
          {children}
        </AdminTabPanel>
      </div>
    </div>
  );
}
