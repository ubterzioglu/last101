import { Check, Copy, RotateCcw } from 'lucide-react';
import type { BankRecommendation } from './types';
import { BANK_DATA_REVIEW } from './data';
import { ToolDataReview } from '@/components/tools/ToolDataReview';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { Chip } from '@/components/site/Chip';
import { toneAt } from '@/components/site/tones';

const RANK_LABELS = ['Ana Öneri', 'Alternatif', 'Üçüncü Seçenek'];

interface BankaResultsProps {
  recommendations: BankRecommendation[];
  copied: boolean;
  onReset: () => void;
  onCopy: () => void;
  /** Focus target after the last answer. */
  focusRef?: (node: HTMLElement | null) => void;
}

export function BankaResults({ recommendations, copied, onReset, onCopy, focusRef }: BankaResultsProps) {
  const [primary, ...others] = recommendations;

  return (
    <Container className="py-10 md:py-12">
      <div className="border-b border-line pb-6">
        <h2
          ref={focusRef}
          tabIndex={-1}
          className="text-[clamp(2rem,3.5vw,2.8rem)] font-extrabold leading-[1.12] tracking-[-0.04em] text-ink focus:outline-none"
        >
          Sonuç
        </h2>
        <p className="mt-2 leading-relaxed text-muted">Cevaplarına göre en uygun bankacılık profilleri</p>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.15fr_1fr] lg:items-start">
        {primary && (
          <Card variant="featured" className="md:p-8">
            <Recommendation rec={primary} label={RANK_LABELS[0]} bulletLimit={5} />
          </Card>
        )}
        {others.length > 0 && (
          <Card noPadding className="divide-y divide-line">
            {others.map((rec, i) => (
              <div key={rec.bank.id} className="p-5 md:p-6">
                <Recommendation rec={rec} label={RANK_LABELS[i + 1]} bulletLimit={2} />
              </div>
            ))}
          </Card>
        )}
      </div>

      <ToolDataReview
        review={BANK_DATA_REVIEW}
        lead="Ücret ve koşullar bankaların kendi fiyat sayfalarından; başvurmadan önce güncel şartları kontrol et"
        className="mt-6"
      />

      <div className="mt-8 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:flex-wrap">
        <Button onClick={onCopy}>
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? 'Kopyalandı!' : 'Sonucu Kopyala'}
        </Button>
        <Button variant="outline" onClick={onReset}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Sıfırla
        </Button>
        <Button href="/" variant="outline">
          Ana Sayfaya Dön
        </Button>
      </div>
    </Container>
  );
}

function Recommendation({ rec, label, bulletLimit }: { rec: BankRecommendation; label: string; bulletLimit: number }) {
  return (
    <article>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <h3 className="text-[19px] font-extrabold leading-snug tracking-[-0.02em] text-ink">
          {rec.rank}. {rec.bank.name}: {label}
        </h3>
        <p className="shrink-0 text-sm font-semibold text-ink">
          Uygunluk Skoru: <span className="text-lg font-extrabold text-brand-700">{Math.round(rec.bank.score)}</span>
        </p>
      </div>

      {rec.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {rec.tags.map((tag, i) => (
            <Chip key={tag} tone={toneAt(i)}>
              {tag}
            </Chip>
          ))}
        </div>
      )}

      <div className="mt-4 border-t border-line pt-4">
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-muted">Neden bu banka?</p>
        <ul className="mt-2.5 space-y-2">
          {rec.bullets.slice(0, bulletLimit).map((b, i) => (
            <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-ink">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </div>

      {rec.bank.note && (
        <div className="mt-4 border-t border-line pt-4">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-muted">Güncel koşullar</p>
          <p className="mt-2 text-sm leading-relaxed text-ink">{rec.bank.note}</p>
        </div>
      )}
    </article>
  );
}
