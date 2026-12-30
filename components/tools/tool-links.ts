import type { LucideIcon } from 'lucide-react';
import type { SiteTone } from '@/components/site/tones';
import { getToolEntry, type ToolRegistryCategory } from '@/lib/tools/registry';

export interface RelatedToolItem {
  href: string;
  icon: LucideIcon;
  title: string;
  description?: string;
  tone?: SiteTone;
}

const CATEGORY_TONES: Record<ToolRegistryCategory, SiteTone> = {
  'Rota ve Strateji': 'blue',
  'Kariyer ve Gelir': 'green',
  'Para ve Günlük Hayat': 'red',
  'Hazırlık ve Yerleşim': 'orange',
  'Yaşam ve Destek': 'yellow',
};

/** Maps tool slugs to ServiceGrid-compatible items (any registry tool), skipping unknown slugs. */
export function getRelatedToolItems(slugs: readonly string[] | undefined): RelatedToolItem[] {
  return (slugs ?? []).flatMap((slug) => {
    const item = getToolEntry(slug);
    if (!item) {
      return [];
    }

    return [
      {
        href: item.href,
        icon: item.icon,
        title: item.title,
        description: item.description,
        tone: CATEGORY_TONES[item.category],
      },
    ];
  });
}

/** Rough completion time: about 15 seconds per question, at least one minute. */
export function estimateMinutes(questionCount: number): number {
  return Math.max(1, Math.ceil(questionCount / 4));
}
