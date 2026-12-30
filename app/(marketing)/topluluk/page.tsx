import { Handshake, Megaphone, MessageCircleQuestion, MessagesSquare, type LucideIcon } from 'lucide-react';
import { createMetadata } from '@/lib/seo/metadata';
import { CtaRow } from '@/components/site/CtaRow';
import { DarkBand } from '@/components/site/DarkBand';
import { PageHead } from '@/components/site/PageHead';
import { PhotoCard } from '@/components/site/PhotoCard';
import { SectionHeader } from '@/components/site/SectionHeader';
import { StepList, type StepItem } from '@/components/site/StepList';
import { TONE_STYLES, toneAt } from '@/components/site/tones';
import { Button } from '@/components/ui/Button';
import { Section } from '@/components/ui/Section';
import { CONTACT_CHANNELS } from '@/constants/contact-channels';
import { cn } from '@/lib/utils/cn';

export const metadata = createMetadata({
  title: "Topluluk: Almanya'daki Türklerin WhatsApp ve Telegram Grubu",
  description:
    "almanya101 topluluğu WhatsApp ve Telegram'da buluşur: soru sor, deneyimini paylaş, şehrinden insanlarla tanış ve duyuruları kaçırma. Katılım ücretsiz.",
  path: '/topluluk',
});

const WHATSAPP_HREF = CONTACT_CHANNELS.find((channel) => channel.id === 'whatsapp')?.href ?? '/iletisim';
const TELEGRAM_HREF = CONTACT_CHANNELS.find((channel) => channel.id === 'telegram')?.href;

interface CommunityFeature {
  title: string;
  description: string;
  icon: LucideIcon;
}

const FEATURES: CommunityFeature[] = [
  {
    title: 'Soru sor',
    description: 'Anmeldung, vize, iş arama veya ev bulma: takıldığın konuyu grupta sor, deneyimli üyelerden cevap al.',
    icon: MessageCircleQuestion,
  },
  {
    title: 'Deneyimini paylaş',
    description: 'Yaşadığın bir süreci anlat; aynı yoldan geçecek biri için en değerli kaynak senin deneyimin olabilir.',
    icon: MessagesSquare,
  },
  {
    title: 'Şehrinden insanlarla tanış',
    description: "Almanya'nın farklı şehirlerinde yaşayan Türklerle tanış, öneri al ve çevreni genişlet.",
    icon: Handshake,
  },
  {
    title: 'Duyuruları kaçırma',
    description: 'Yeni araçlar, rehberler ve buluşmalar önce toplulukta duyurulur. Telegram kanalı anlık bildirim için.',
    icon: Megaphone,
  },
];

const JOIN_STEPS: StepItem[] = [
  { title: 'Bağlantıya dokun', description: 'WhatsApp topluluk bağlantısı telefonunda veya bilgisayarında açılır.' },
  { title: 'Kendini kısaca tanıt', description: 'Hangi şehirdesin, Almanya yolculuğunun neresindesin?' },
  { title: 'Sorunu sor', description: 'Cevaplar, topluluk üyelerinin kendi deneyimlerinden gelir.' },
];

function FeatureTiles() {
  return (
    <ul className="grid grid-cols-1 border-y border-line sm:grid-cols-2 lg:grid-cols-4">
      {FEATURES.map(({ title, description, icon: Icon }, index) => {
        const tone = TONE_STYLES[toneAt(index)];
        return (
          <li
            key={title}
            className={cn(
              'px-[18px] py-6',
              index > 0 && 'border-t border-line sm:border-t-0',
              index % 2 === 1 && 'sm:border-l',
              index >= 2 && 'sm:border-t lg:border-t-0',
              index > 0 && 'lg:border-l'
            )}
          >
            <span aria-hidden="true" className={cn('flex h-10 w-10 items-center justify-center rounded-tile', tone.tint, tone.text)}>
              <Icon className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <h3 className="mt-4 text-[17px] font-extrabold leading-snug tracking-[-0.02em] text-ink">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>
          </li>
        );
      })}
    </ul>
  );
}

export default function ToplulukPage() {
  return (
    <>
      <PageHead
        eyebrow="Topluluk"
        title="Almanya'daki Türklerle"
        accent="WhatsApp'ta buluş"
        description="almanya101 topluluğu bir WhatsApp grubunda buluşur. Soru sor, deneyimini paylaş, şehrinden insanlarla tanış. Katılım ücretsiz, üyelik gerekmez."
        actions={
          <>
            <Button href={WHATSAPP_HREF} external arrow>
              WhatsApp Topluluğuna Katıl
            </Button>
            {TELEGRAM_HREF ? (
              <Button href={TELEGRAM_HREF} external variant="outline" arrow>
                Telegram kanalı
              </Button>
            ) : null}
          </>
        }
        media={
          <PhotoCard src="/images/site/ofis-ekip.webp" alt="Açık plan bir ofiste masalarında çalışan insanlar" priority />
        }
      />

      <Section aria-labelledby="toplulukta-neler-var">
        <SectionHeader
          id="toplulukta-neler-var"
          title="Toplulukta neler oluyor?"
          description="Sitede ayrı bir forum yok; sohbet, sorular ve duyurular WhatsApp ve Telegram'da."
          className="mb-10"
        />
        <FeatureTiles />
      </Section>

      <DarkBand
        id="topluluga-katil"
        title="Nasıl katılırsın?"
        description="Topluluk üyelerinin cevapları kişisel deneyime dayanır ve resmî danışmanlık yerine geçmez. Önemli kararlarda ilgili kurumun bilgisine de bak."
      >
        <StepList steps={JOIN_STEPS} tone="light" layout="columns" />
      </DarkBand>

      <CtaRow
        title="Bir sorunu toplulukla paylaş"
        description="Cevap beklerken araçlarımızla kendi durumunu netleştirebilirsin."
        action={
          <div className="flex flex-wrap gap-3">
            <Button href={WHATSAPP_HREF} external arrow>
              WhatsApp Topluluğuna Katıl
            </Button>
            <Button href="/almanya-araclari" variant="outline" arrow>
              Araçlara göz at
            </Button>
          </div>
        }
      />
    </>
  );
}
