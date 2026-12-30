import { Calculator, MapPin, MessageCircle } from 'lucide-react';
import { ArrowLink } from '@/components/site/ArrowLink';
import { HeadingAccent } from '@/components/site/HeadingAccent';
import { PhotoCard } from '@/components/site/PhotoCard';
import { ShortcutTile } from '@/components/site/ShortcutTile';
import { SplitHero } from '@/components/site/SplitHero';
import { Button } from '@/components/ui/Button';
import { TOOLS_HUB_HREF } from '@/lib/tools/registry';

interface HomeHeroProps {
  /** WhatsApp community invite; the WhatsApp shortcut is left out without it. */
  whatsappHref?: string;
}

const HERO_DESCRIPTION =
  'Almanya101, Almanya\'ya taşınmayı planlayan veya burada yaşayan Türkler için hazırlanmış Türkçe bir rehberdir. Günlük yaşam, resmi işlemler, iş bulma, belgeler ve topluluk konularında adım adım yol gösterir. Vize, maaş, banka, sigorta ve para transferi gibi kararlar için ücretsiz araçlar; belgeler, haberler ve topluluk kanallarıyla da bir sonraki adımını netleştirmene yardım eder.';

/** Home hero. The `home-hero` class is the Speakable JSON-LD target (`.home-hero p`). */
export function HomeHero({ whatsappHref }: HomeHeroProps) {
  return (
    <SplitHero
      decorated
      className="home-hero"
      eyebrow="Yaşam rehberi, iş fırsatları ve güçlü topluluk bağlantıları"
      title={
        <>
          <span className="block">Almanya&apos;da</span>{' '}
          <span className="block">
            <HeadingAccent>Yaşam ve İş</HeadingAccent> İçin
          </span>{' '}
          <span className="block">Türkçe Rehber</span>
        </>
      }
      description={HERO_DESCRIPTION}
      actions={
        <>
          <Button href="/almanya-yolunu-sec" arrow>
            Almanya yolunu seç
          </Button>
          <ArrowLink href={TOOLS_HUB_HREF}>Tüm araçları gör</ArrowLink>
        </>
      }
      media={
        <PhotoCard
          src="/images/site/berlin-brandenburger-tor.webp"
          alt="Berlin'de Brandenburg Kapısı ve önündeki meydanda yürüyen insanlar"
          priority
          chip={{ label: 'Berlin', icon: MapPin }}
          footer={
            <>
              <span>Yalnız değilsin! almanya101 seninle.</span>
              <ArrowLink href="/topluluk">Topluluğa katıl</ArrowLink>
            </>
          }
        />
      }
      aside={
        <div className="grid grid-cols-2 gap-3">
          <ShortcutTile href="/maas-hesaplama" icon={Calculator} label="Brütten nete maaş hesapla" tone="brand" />
          {whatsappHref ? (
            <ShortcutTile
              href={whatsappHref}
              icon={MessageCircle}
              label="WhatsApp topluluğuna katıl"
              tone="band"
              external
            />
          ) : null}
        </div>
      }
    />
  );
}
