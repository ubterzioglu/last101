import { CollectionPageJsonLd } from '@/components/seo/JsonLd';
import { createMetadata } from '@/lib/seo/metadata';
import { TOOL_REGISTRY, TOOLS_HUB_HREF } from '@/lib/tools/registry';
import { CANONICAL_SITE_URL } from '@/lib/utils/constants';
import { ToolHubView } from './ToolHubView';

const TITLE = 'Almanya Araçları: Maaş, Vize, Banka ve Yol Seçimi';
const DESCRIPTION =
  'Almanya\'ya taşınırken ve yaşarken işine yarayacak bütün ücretsiz araçlar: maaş hesaplama, vize ve yol seçimi, banka ve sigorta, şehir uyumu, tatil planı ve Türkçe hizmet rehberi.';

export const metadata = createMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: TOOLS_HUB_HREF,
});

export default function AlmanyaAraclariPage() {
  return (
    <>
      <CollectionPageJsonLd
        title={TITLE}
        description={DESCRIPTION}
        url={`${CANONICAL_SITE_URL}${TOOLS_HUB_HREF}`}
        items={TOOL_REGISTRY.map((tool) => ({ url: tool.href, name: tool.title }))}
      />
      <ToolHubView
        title="Almanya'ya taşınırken ve yaşarken "
        accent="kullanacağın bütün araçlar"
        description="Yol ve vize seçimi, maaş hesaplama, banka ve sigorta, ilk 90 gün, şehir uyumu, tatil planı ve Türkçe hizmet veren uzmanlar. Her kartta aracın ne işe yaradığını ve nasıl açıldığını görürsün."
      />
    </>
  );
}
