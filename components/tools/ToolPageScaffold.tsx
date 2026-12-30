import { BreadcrumbJsonLd, FaqJsonLd, WebPageJsonLd } from '@/components/seo/JsonLd';
import { ToolFaq } from '@/components/tools/ToolFaq';
import { ToolHero } from '@/components/tools/ToolHero';
import { ToolInfoBand } from '@/components/tools/ToolInfoBand';
import { ToolLegalNote, ToolResources } from '@/components/tools/ToolResources';
import { estimateMinutes } from '@/components/tools/tool-links';
import { FREE_QUESTION_LIMIT } from '@/lib/tools/gate';
import { getToolEntry } from '@/lib/tools/registry';
import { SITE_URL } from '@/lib/utils/constants';
import type { ToolConfig } from '@/lib/tools/types';

function buildHeroStats(questionCount: number) {
  return [
    { value: String(questionCount), label: 'soru' },
    { value: `${estimateMinutes(questionCount)} dk`, label: 'tahmini süre' },
    { value: `İlk ${FREE_QUESTION_LIMIT}`, label: 'soru girişsiz' },
  ];
}

/**
 * Config-driven questionnaire page. Everything but the interactive panel
 * (children) is rendered on the server, so the page is static and the
 * intro, sources and FAQ are in the HTML for every visitor. The panel opens
 * the first questions to everyone and gates the rest (ToolExperience).
 */
export function ToolPageScaffold({
  config,
  children,
}: {
  config: ToolConfig;
  children: React.ReactNode;
}) {
  const pageUrl = new URL(config.path, SITE_URL).toString();

  return (
    <>
      <WebPageJsonLd title={config.title} description={config.description} url={pageUrl} />
      <BreadcrumbJsonLd
        items={[
          { name: 'Ana Sayfa', url: new URL('/', SITE_URL).toString() },
          { name: config.title, url: pageUrl },
        ]}
      />
      <FaqJsonLd items={config.faqs} />
      <div className="bg-page text-ink">
        <ToolHero
          eyebrow={getToolEntry(config.slug)?.category ?? 'Araç'}
          title={config.title}
          intro={config.intro}
          stats={buildHeroStats(config.estimatedQuestionCount)}
          howItWorks={config.howItWorks}
        />

        {children}

        <ToolInfoBand why={config.why} whoFor={config.whoFor} />

        {(config.officialSources.length > 0 || (config.relatedTools?.length ?? 0) > 0) && (
          <ToolResources officialSources={config.officialSources} relatedTools={config.relatedTools} />
        )}

        <ToolFaq name={`${config.slug}-sss`} items={config.faqs} />

        <ToolLegalNote>{config.legalNote}</ToolLegalNote>
      </div>
    </>
  );
}
