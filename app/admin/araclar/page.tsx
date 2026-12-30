import { AraclarAdminClient, type ToolCatalogRow } from '@/components/admin/AraclarAdminClient';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import type { SiteTone } from '@/components/site/tones';
import { TOOL_CATALOG, getToolHref } from '@/lib/tools/catalog';
import { TOOL_QUESTIONNAIRE_REGISTRY } from '@/lib/tools/surveys';
import type { ToolCatalogItem } from '@/lib/tools/types';

export const metadata = {
  robots: { index: false, follow: false },
};

const CATEGORY_TONE: Record<ToolCatalogItem['category'], SiteTone> = {
  'Rota ve Strateji': 'blue',
  'Kariyer ve Gelir': 'green',
  'Hazırlık ve Yerleşim': 'yellow',
  'Yaşam ve Destek': 'red',
};

/**
 * Catalog rows are built here, on the server: the questionnaire registry (every question of
 * every tool) stays out of the client bundle; the browser only gets counts.
 */
function buildRows(): ToolCatalogRow[] {
  const registry = TOOL_QUESTIONNAIRE_REGISTRY as Record<string, { questions: unknown[] } | undefined>;
  return TOOL_CATALOG.map((tool) => {
    const config = registry[tool.slug];
    const realQuestionCount = config ? config.questions.length : null;
    return {
      slug: tool.slug,
      href: getToolHref(tool.slug),
      title: tool.title,
      description: tool.description,
      category: tool.category,
      categoryTone: CATEGORY_TONE[tool.category] ?? 'blue',
      catalogQuestionCount: tool.questionCount,
      realQuestionCount,
      mismatch: realQuestionCount !== null && realQuestionCount !== tool.questionCount,
    };
  });
}

export default function AdminAraclarPage() {
  const rows = buildRows();
  const registered = rows.filter((row) => row.realQuestionCount !== null);
  const mismatchCount = rows.filter((row) => row.mismatch).length;
  const totalQuestions = registered.reduce((sum, row) => sum + (row.realQuestionCount ?? 0), 0);

  return (
    <div className="min-h-screen bg-page text-ink">
      <AdminPageHeader
        eyebrow="Sistem"
        title="Araç Kataloğu"
        description="Sitedeki interaktif araçların listesi: kategori, açıklama ve gerçek soru sayısı. Soru sayısı aracın anket yapılandırmasından okunur; katalogdaki gösterim değeri farklıysa satırda işaretlenir."
      />
      <div className="space-y-6 px-4 py-8 sm:px-6 lg:px-9">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <AdminStatCard label="Toplam araç" value={rows.length} tone="blue" />
          <AdminStatCard label="Anketli araç" value={registered.length} tone="green" />
          <AdminStatCard label="Toplam soru" value={totalQuestions} tone="yellow" />
          <AdminStatCard label="Katalog uyuşmazlığı" value={mismatchCount} tone={mismatchCount > 0 ? 'red' : 'green'} />
        </div>
        {mismatchCount > 0 ? (
          <AdminNotice tone="warning">
            {mismatchCount} aracın katalogdaki soru sayısı anketle uyuşmuyor. lib/tools/catalog.ts içindeki questionCount
            değerini güncelle.
          </AdminNotice>
        ) : null}
        <AraclarAdminClient rows={rows} />
      </div>
    </div>
  );
}
