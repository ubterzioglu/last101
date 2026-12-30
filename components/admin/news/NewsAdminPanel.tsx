'use client';

import { useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useUnsavedChanges } from '@/components/admin/AdminSessionContext';
import { NewsAdminShell, type NewsAdminTab, type NewsAdminTabItem } from '@/components/admin/news/NewsAdminShell';
import { NewsQueueAdminClient } from '@/components/admin/news/NewsQueueAdminClient';
import { NewsEditorAdminClient } from '@/components/admin/news/NewsEditorAdminClient';
import { NewsSourcesAdminClient } from '@/components/admin/news/NewsSourcesAdminClient';
import { NewsPipelineAdminClient } from '@/components/admin/news/NewsPipelineAdminClient';
import { NewsSettingsAdminClient } from '@/components/admin/news/NewsSettingsAdminClient';
import { NewsGuideAdminClient } from '@/components/admin/news/NewsGuideAdminClient';

const TAB_IDS: readonly NewsAdminTab[] = ['kuyruk', 'editor', 'kaynaklar', 'pipeline', 'ayarlar', 'kilavuz'];

const TAB_META: Record<NewsAdminTab, { title: string; description: string }> = {
  kuyruk: {
    title: 'Haberler',
    description: 'İnceleme kuyruğunu, yayındaki haberleri ve editoryal işlemleri buradan yönet.',
  },
  editor: {
    title: 'Haber Editörü',
    description: 'Başlık, özet, kaynak ve hero ayarlarını düzenle. Sağ panelde ham veri ve işlem geçmişi görünür.',
  },
  kaynaklar: {
    title: 'Kaynaklar',
    description: 'RSS, MRSS ve manuel kaynakları yönet; test et, öncelik ver ve tek tek çalıştır.',
  },
  pipeline: {
    title: 'Pipeline',
    description: 'Elle tetikleme, son çalışmalar ve çalışma günlükleri.',
  },
  ayarlar: {
    title: 'Pipeline Ayarları',
    description: 'Kod değiştirmeden pipeline davranışını, saklama sürelerini ve yapay zeka limitlerini güncelle.',
  },
  kilavuz: {
    title: 'Haber Kılavuzu',
    description: 'Otomatik haber akışının adım adım kullanımı.',
  },
};

function parseTab(value: string | null): NewsAdminTab {
  return TAB_IDS.includes(value as NewsAdminTab) ? (value as NewsAdminTab) : 'kuyruk';
}

/**
 * Single-page news admin. The URL is the source of truth (`?tab=`, `?id=` for the editor, queue
 * filters), so dashboard deep links, guide links and the back button all land on the right tab.
 * Leaving a tab with unsaved editor changes asks first.
 */
export function NewsAdminPanel() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { confirmLeave } = useUnsavedChanges();

  const activeTab = parseTab(searchParams.get('tab'));
  const editingPostId = activeTab === 'editor' ? searchParams.get('id') : null;

  const navigate = useCallback(
    (tab: NewsAdminTab, postId: string | null = null) => {
      const params = new URLSearchParams();
      params.set('tab', tab);
      if (tab === 'editor' && postId) params.set('id', postId);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router],
  );

  const goToTab = useCallback(
    async (tab: NewsAdminTab) => {
      if (tab === activeTab) return;
      if (!(await confirmLeave())) return;
      // The editor tab from the tab bar always opens a fresh "new post" form.
      navigate(tab, null);
    },
    [activeTab, confirmLeave, navigate],
  );

  const openEditor = useCallback(
    async (postId: string | null) => {
      if (!(await confirmLeave())) return;
      navigate('editor', postId);
    },
    [confirmLeave, navigate],
  );

  const tabs: NewsAdminTabItem[] = TAB_IDS.map((id) => ({
    id,
    label:
      id === 'kuyruk'
        ? 'Kuyruk'
        : id === 'editor'
          ? editingPostId
            ? 'Editör'
            : 'Yeni Haber'
          : id === 'kaynaklar'
            ? 'Kaynaklar'
            : id === 'pipeline'
              ? 'Pipeline'
              : id === 'ayarlar'
                ? 'Ayarlar'
                : 'Kılavuz',
  }));

  const meta = TAB_META[activeTab];

  return (
    <NewsAdminShell
      title={meta.title}
      description={meta.description}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={(tab) => void goToTab(tab)}
    >
      {activeTab === 'kuyruk' ? (
        <NewsQueueAdminClient onEdit={(id) => void openEditor(id)} onCreateNew={() => void openEditor(null)} />
      ) : null}
      {activeTab === 'editor' ? (
        <NewsEditorAdminClient
          key={editingPostId ?? 'new'}
          postId={editingPostId ?? undefined}
          onCreated={(id) => navigate('editor', id)}
          onDeleted={() => navigate('kuyruk')}
        />
      ) : null}
      {activeTab === 'kaynaklar' ? <NewsSourcesAdminClient /> : null}
      {activeTab === 'pipeline' ? <NewsPipelineAdminClient /> : null}
      {activeTab === 'ayarlar' ? <NewsSettingsAdminClient /> : null}
      {activeTab === 'kilavuz' ? <NewsGuideAdminClient /> : null}
    </NewsAdminShell>
  );
}
