import { SectionHeader } from '@/components/site/SectionHeader';
import { ServiceGrid } from '@/components/site/ServiceGrid';
import type { ServiceGroup } from '@/components/site/ServiceGrid';
import { Section } from '@/components/ui/Section';
import { HOMEPAGE_ITEMS, HOME_TOOL_GROUPS } from '@/constants/home-data';
import { TOOL_REGISTRY, TOOLS_HUB_HREF } from '@/lib/tools/registry';

const SERVICE_GROUPS: ServiceGroup[] = HOME_TOOL_GROUPS.map((group) => ({
  title: group.title,
  tone: group.tone,
  items: HOMEPAGE_ITEMS.filter((item) => item.group === group.id).map(({ href, icon, title, description, meta }) => ({
    href,
    icon,
    title,
    description,
    meta,
  })),
}));

/** Curated tools grouped by intent (3-column hairline grid); the hub lists every tool. */
export function HomeServicesSection() {
  return (
    <Section aria-labelledby="home-services-title">
      <SectionHeader
        id="home-services-title"
        eyebrow="Araçlar"
        title="İhtiyacına göre başla,"
        accent="en çok kullanılan araçlar"
        link={{ href: TOOLS_HUB_HREF, label: `Tüm araçlar (${TOOL_REGISTRY.length})` }}
        className="mb-10"
      />
      {/* Two-line descriptions: the full text stays in the DOM for search and screen readers. */}
      <ServiceGrid groups={SERVICE_GROUPS} columns={3} className="[&_p]:line-clamp-2" />
    </Section>
  );
}
